"""Collects recent jobs for the RoleHook website and saves them in jobs.json.

GitHub runs this once a day (see .github/workflows/collect.yml). It keeps only facts about each job: title, agency,
place, date, link, and the skills, years and degree it asks for. It never saves the job description itself.
"""
import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from playwright.sync_api import sync_playwright

import app

ROOT = Path(__file__).resolve().parent.parent
JOBS, PORTALS = ROOT / "jobs.json", Path(__file__).resolve().parent / "portals.json"
TITLES = "engineer, developer, analyst"  # for portals that only show jobs after a search
PER_PORTAL = 60      # most jobs to keep from each portal
RECHECK_DAYS = 7     # how often to test each portal and re-read its terms

# Showing jobs to other people needs more care than searching for yourself, so this also stops at
# "personal use only" and at rules against linking. It's a word search, not legal advice.
app.BANS = re.compile(app.BANS.pattern + r"|\bpersonal(,? (and )?non-?commercial)? use\b|\bnon-?commercial\b"
                      r"|\b(may not|prohibit\w*|without)\b[^.]{0,60}\blink(ing|s)?\b", re.I)
EXCLUDED = {"Apex Systems": "Its terms allow personal use only"}


def terms_of(portal):
    """Check the terms of a portal whose job list we already know how to read."""
    try:
        with sync_playwright() as p:
            page = app.open_browser(p, headless=True).new_page()
            page.goto(portal["url"], wait_until="domcontentloaded", timeout=45000)
            page.wait_for_timeout(3000)
            return app.terms_problem(page, app.all_links(page))
    except Exception as error:
        print("Could not check terms:", portal["name"], error)
        return "Couldn't check its terms"


def choose_portals(today):
    """Test each portal about once a week. Returns {name: result}."""
    saved = json.loads(PORTALS.read_text(encoding="utf-8")) if PORTALS.exists() else {}
    fresh = (today - timedelta(days=RECHECK_DAYS)).isoformat()

    def test(name, run):
        old = saved.get(name)
        return old if old and old["checked"] > fresh else run() | {"checked": today.isoformat()}

    def known(portal):
        why = EXCLUDED.get(portal["name"]) or terms_of(portal)
        return {"status": "manual", "message": why} if why else {"status": "works", "message": "", **portal}

    tasks = [(p["name"], lambda p=p: known(p)) for p in app.SEARCHED]
    tasks += [(name, lambda n=name, u=url: app.check_portal(n, u, today)) for name, url, note in app.OPEN_YOURSELF if not note]
    with ThreadPoolExecutor(app.AT_ONCE) as pool:
        results = dict(zip([n for n, _ in tasks], pool.map(lambda t: test(*t), tasks)))
    for name, url, note in app.OPEN_YOURSELF:
        if note:
            results[name] = {"status": "manual", "message": note, "checked": today.isoformat()}
    PORTALS.write_text(json.dumps(results, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    return results


def facts(title, description):
    equal = re.search(r"\bor equivalent\b|\bequivalent (work |practical )?experience\b", description, re.I)
    return {"skills": app.wanted_skills(title, description), "years": app.years_wanted(description),
            "degree": app.degree(description, min), "equal": bool(equal),
            "flags": [label for pattern, label in app.FLAGS if re.search(pattern, title + "\n" + description, re.I)]}


def collect(portal, before, today):
    """One portal's recent jobs. before holds yesterday's jobs by link, so known jobs aren't opened again."""
    found, message = app.search_portal({"next": None, **portal}, today, TITLES)
    if not found:  # the site may be down today, so keep what we had
        kept = [j for j in before.values() if j["portal"] == portal["name"] and j["posted"] and
                (today - date.fromisoformat(j["posted"])).days <= app.DAYS]
        return kept, message or "Found no jobs"
    found = sorted((j for j in found if j["age"] is None or j["age"] <= app.DAYS), key=lambda j: (j["age"] is None, j["age"] or 0))[:PER_PORTAL]
    app.read_jobs([j for j in found if before.get(j["url"], {}).get("facts") is None], today)
    jobs = []
    for job in found:
        old = before.get(job["url"], {})
        posted = (today - timedelta(days=job["age"])).isoformat() if job["age"] is not None else old.get("posted")
        if posted and (today - date.fromisoformat(posted)).days > app.DAYS:
            continue
        jobs.append({"title": job["title"], "place": job["place"], "portal": portal["name"], "url": job["url"], "posted": posted,
                     "facts": facts(job["title"], job["description"]) if job.get("description") else old.get("facts")})
    return jobs, message


def main():
    today = datetime.now(timezone.utc).date()
    old = json.loads(JOBS.read_text(encoding="utf-8")) if JOBS.exists() else {"jobs": []}
    before = {j["url"]: j for j in old["jobs"]}
    portals = choose_portals(today)
    use = [{"name": name, **result} for name, result in portals.items() if result["status"] != "manual"]
    with ThreadPoolExecutor(app.AT_ONCE) as pool:
        results = list(pool.map(lambda p: collect(p, before, today), use))
    jobs = {j["url"]: j for found, _ in results for j in found if j["url"].startswith(("https://", "http://"))}
    if not jobs and before:
        sys.exit("Found no jobs anywhere, so jobs.json was left as it was.")
    links = {p["name"]: p["url"] for p in app.SEARCHED} | {n: u.replace("/q-{q}", "").replace("{k}", "") for n, u, _ in app.OPEN_YOURSELF}
    counts = {p["name"]: (len(found), message) for p, (found, message) in zip(use, results)}
    report = [{"name": n, "url": links[n], "on": n in counts, "count": counts.get(n, (0, ""))[0],
               "message": counts[n][1] if n in counts else portals[n]["message"]} for n in links]
    JOBS.write_text(json.dumps({"collected": datetime.now(timezone.utc).isoformat(timespec="minutes"), "portals": report,
                                "jobs": sorted(jobs.values(), key=lambda j: j["posted"] or "", reverse=True)},
                               ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
    print(f"{len(jobs)} jobs from {len(use)} portals")
    for row in report:
        print(f"  {'on ' if row['on'] else 'off'} {row['name']}: {row['count']} {row['message']}")


if __name__ == "__main__":
    main()

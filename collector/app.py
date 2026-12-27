"""RoleHook, version 6. Hook the role that fits you.

Runs only on your computer. Type a job title and it searches your agency
portals for jobs from the last 7 days and scores each one against your resume. Tick the ones you want and it opens each
one, then fills in the application form when it appears. It never clicks Submit.

Start:  python app.py    then open http://127.0.0.1:5050
"""
import html
import json
import os
import re
import threading
import time
import uuid
import zipfile
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from pathlib import Path
from urllib.parse import quote, urlparse
from urllib.robotparser import RobotFileParser

from flask import Flask, abort, redirect, render_template_string, request
from playwright.sync_api import sync_playwright

PORT = 5050
DAYS = 7        # how recent a job must be
MAX_OPEN = 5    # most jobs to open at once
MAX_PAGES = 10  # most pages to read on each portal per search
MAX_SECONDS = 90  # most time to spend on each portal per search
AT_ONCE = 5     # portals to read at the same time

# Portals RoleHook searches for you.
#   link: what a job's address looks like    next: address of page {n}, or None to click "Next"
# "Check my portals" adds more to this list. What it finds is saved in data.json.
SEARCHED = [
    {"name": "Apex Systems", "url": "https://www.apexsystems.com/search-results-usa",
     "link": r"apexsystems\.com/job/", "next": "https://www.apexsystems.com/search-results-usa?pagenumber={n}"},
    {"name": "Matlen Silver", "url": "https://matlensilver.com/jobs/",
     "link": r"matlensilver\.com/job/", "next": "https://matlensilver.com/jobs/page/{n}/"},
    {"name": "Beacon Hill", "url": "https://bhsg.com/jobs/job-search/",
     "link": r"bhsg\.com/jobs/job/", "next": None},
]

# The rest. A note means it has to stay manual. The others are tried by "Check my portals".
# {q} and {k} in an address are replaced by the job title you search for.
JOBDIVA = "Asks you to confirm you're human"
OPEN_YOURSELF = [
    ("Insight Global", "https://insightglobal.com/jobs/", ""),
    ("Addison Group", "https://addisongroup.gosnaphop.com/jobs/results/", ""),
    ("Method360", "https://www.method360.com/join-us", ""),
    ("Codeforce", "https://codeforce.com/jobs/", ""),
    ("W3Global", "https://www.w3global.com/", ""),
    ("Vaco", "https://jobs.vaco.com/home#search", ""),
    ("Computer Futures", "https://www.computerfutures.com/en-us/", ""),
    ("Robert Half", "https://www.roberthalf.com/us/en/jobs/all/all", "Its terms don't allow automated searching"),
    ("Randstad", "https://www.randstadusa.com/jobs/q-{q}/", ""),
    ("Aditi Consulting", "https://www2.jobdiva.com/portal/?a=lmjdnwstygivzwlr4davpil0fjeac503f5em529l58yp19ouif1l5b73opy9iwzs&compid=0#/", JOBDIVA),
    ("TEKsystems", "https://careers.teksystems.com/us/en/search-results?keywords={k}", ""),
    ("Nigel Frank", "https://www.nigelfrank.com/microsoft-jobs", ""),
    ("Brooksource", "https://jobs.brooksource.com/", ""),
    ("Axelon", "https://www.axelon.com/search-jobs/", "Uses JobDiva"),
    ("Clearbridge", "https://clearbridgetech.com/career-portal/", ""),
    ("GlobalLogic", "https://www.globallogic.com/careers/", ""),
    ("IIC", "https://www.iic.com/current-openings", ""),
    ("LeadStack", "https://leadstackinc.com/careers/", "Uses JobDiva"),
    ("Tech Providers", "https://careers.techproviders.com/index.smpl", ""),
    ("3B Staffing", "https://3bstaffing.com/jobs/", ""),
    ("INSPYR Solutions", "https://www.inspyrsolutions.com/job-search/", ""),
    ("Apptad", "https://apptad.com/open-positions/", ""),
    ("Avanciers", "https://www.avanciers.com/cpg/consulting-jobs", ""),
    ("BCforward", "https://bcforward.jobs.net/jobs?", ""),
    ("Bravens", "https://www.bravensinc.com/current-open-positions/", ""),
    ("Compunnel", "https://www.compunnel.com/job-search/?keyword=&location_id=1&location=United+States", ""),
    ("AVTECH Solutions", "https://www.avtechsol.com/active_job.html", ""),
    ("JobDiva portal A", "https://www1.jobdiva.com/portal/?a=2wjdnwjnm5telleep0iisd2mzs36nu08ab4ef18i9t9tw91qs5fq8ryeltqp4c4n&compid=0#/", JOBDIVA),
    ("OrangePeople", "https://www.orangepeople.com/jobs", ""),
    ("Eleven Recruiting", "https://elevenrecruiting.com/jobs/", ""),
    ("Brillius", "https://brillius.com/open-positions/", ""),
    ("Innova Solutions", "https://jobsusa.innovasolutions.com/search-jobs", ""),
    ("HYR Global Source", "https://www.hyrglobalsource.com/career.html", ""),
    ("Yoh", "https://jobs.yoh.com/#/", ""),
    ("Alderson Loop", "https://www.aldersonloop.com/careers", ""),
    ("Akkodis", "https://www.akkodis.com/en-us/careers/job-results", ""),
    ("System One", "https://jobs.systemone.com/", ""),
    ("Mitchell Martin", "https://www.mitchellmartin.com/candidate-portal/", ""),
    ("KellyMitchell", "https://www.careers.kellymitchell.com/", ""),
    ("Kelly", "https://www.mykelly.com/job-search/?_country=united-states&_employment_type=temporary&_category=information-technology", ""),
    ("Artech", "https://consultingjobs.artech.com/", ""),
    ("JobDiva portal B", "https://www2.jobdiva.com/portal/?a=icjdnwgi8i2v6ws8hm4k26gwwozs8k0120mqwy37s7qipwgifho37syov497b8ia&jobid=25539893#/", JOBDIVA),
    ("Infobahn Softworld", "https://www.infobahnsw.com/us/", ""),
    ("ICONMA", "https://www2.jobdiva.com/portal/?a=9bjdnw2mlhip8doaz2t0q9w4wphk960418ms6mtfp5oxvgnr76bfafpnr8c62y27&compid=0#/", JOBDIVA),
    ("Synechron", "https://www.synechron.com/careers/jobs", ""),
    ("Motion Recruitment", "https://motionrecruitment.com/tech-jobs", ""),
    ("Michael Page", "https://www.michaelpage.com/", ""),
    ("EPAM", "https://www.epam.com/careers", ""),
    ("InnoSoul", "https://innosoul.com/hotjobs/", ""),
    ("APN Consulting", "https://www1.jobdiva.com/portal/?a=xljdnwfnkqhs5at7ayj3b8lz3qkfkz0066mhtjhu4qb6fj2x7o0cr2rdny2rrxkl&compid=0#/", JOBDIVA),
    ("Harnham", "https://www.harnham.com/job-search/?_location=united-states&_job_type=contract", ""),
    ("SysMind", "https://www.sysmind.com/careers/?job_id=", ""),
    ("Eclaro", "https://www.careers-eclaro.com/job-search?country_code=US", ""),
]
DATA = Path(__file__).resolve().parent / "data"
DB = DATA / "data.json"
LOCK = threading.RLock()

PROFILE_FIELDS = [
    ("first_name", "First name"), ("last_name", "Last name"),
    ("email", "Email"), ("phone", "Phone"),
    ("location", "City, state"), ("country", "Country"), ("company", "Current company"),
    ("linkedin", "LinkedIn URL"), ("website", "Portfolio or website"),
    ("github", "GitHub URL"),
]

# Form label pattern -> profile value. Strict on purpose: a blank is better than a wrong answer.
LABEL_RULES = [
    (r"(legal )?first name", "first_name"),
    (r"(legal )?last name|surname|family name", "last_name"),
    (r"(your )?(full )?(legal )?name", "full_name"),
    (r"(your )?e ?mail( address)?", "email"),
    (r"(mobile |cell )?phone( number)?", "phone"),
    (r"(current )?(location|city)( city)?", "location"),
    (r"country|(what is your )?(current )?country of residence", "country"),
    (r"(please choose the )?country in which you are located", "country"),
    (r"current (company|employer)", "company"),
    (r"(your )?linkedin( profile)?( url| link)?", "linkedin"),
    (r"(your )?github( profile)?( url| link)?", "github"),
    (r"(your )?(personal )?(website|portfolio)( url| link)?", "website"),
]
PERSONAL = re.compile(r"\b(gender|sex|race|ethnic\w*|hispanic|veteran|disab\w*|sexual|transgender|pronouns|age)\b")
# Lever's names for voluntary self-identification fields, including the "Name" box that signs the disability form.
PERSONAL_HINT = re.compile(r"eeo|disab|veteran|survey|pronoun")


# ---------- storage ----------

def load():
    with LOCK:
        if DB.exists():
            return json.loads(DB.read_text(encoding="utf-8"))
        return {"profile": {}, "answers": {}, "jobs": [], "portals": {}}


def change(fn):
    with LOCK:
        db = load()
        fn(db)
        DATA.mkdir(exist_ok=True)
        tmp = DB.with_suffix(".tmp")
        tmp.write_text(json.dumps(db, indent=2), encoding="utf-8")
        tmp.replace(DB)


def update_job(job_id, **values):
    def fn(db):
        for job in db["jobs"]:
            if job["id"] == job_id:
                job.update(values)
    change(fn)


# ---------- form filling ----------

def norm(text):
    text = re.sub(r"\((optional|required)\)", " ", (text or "").lower())
    return " ".join(re.sub(r"[^\w]+", " ", text).split())


# ---------- searching the portals ----------

# For each job link, takes the biggest box around it that holds no other job.
CARDS = r"""pattern => {
  const isJob = a => new RegExp(pattern).test(a.href);
  const jobs = box => new Set([...box.querySelectorAll('a[href]')].filter(isJob).map(a => a.href));
  const lines = box => {  // each piece of text on its own line, even where the site runs them together
    const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), found = [];
    while (walk.nextNode()) {
      const t = walk.currentNode.textContent.trim();
      if (t && !walk.currentNode.parentElement.closest('script, style')) found.push(t);
    }
    return found.join('\n');
  };
  const seen = new Set(), out = [];
  for (const a of document.querySelectorAll('a[href]')) {
    if (!isJob(a) || seen.has(a.href)) continue;
    seen.add(a.href);
    let box = a;
    while (box.parentElement && jobs(box.parentElement).size <= 1 && box.parentElement.innerText.length < 700) box = box.parentElement;
    const vague = t => !t || /^(apply|view|read|learn|see|more|details|share|save|job details)\b.{0,20}$/i.test(t);
    const first = e => (e ? e.innerText : '').trim().split('\n')[0].trim();
    const title = [first(a.querySelector('h1, h2, h3, h4, h5')), first(a), ...[...box.querySelectorAll('a[href], h1, h2, h3, h4, h5, h6')]
      .filter(e => e.tagName !== 'A' || e.href === a.href).map(first)].find(t => !vague(t));
    if (title) out.push({url: a.href, title, text: lines(box)});
  }
  return out;
}"""

MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split()
STATES = dict(zip(
    "alabama,alaska,arizona,arkansas,california,colorado,connecticut,delaware,florida,georgia,hawaii,idaho,illinois,"
    "indiana,iowa,kansas,kentucky,louisiana,maine,maryland,massachusetts,michigan,minnesota,mississippi,missouri,montana,"
    "nebraska,nevada,new hampshire,new jersey,new mexico,new york,north carolina,north dakota,ohio,oklahoma,oregon,"
    "pennsylvania,rhode island,south carolina,south dakota,tennessee,texas,utah,vermont,virginia,washington,west virginia,"
    "wisconsin,wyoming,district of columbia".split(","),
    "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI "
    "SC SD TN TX UT VT VA WA WV WI WY DC".split()))
PLACE = re.compile(r"([A-Z][\w .'’/-]{1,40}),\s*(" + "|".join(STATES.values()) + r"|(?i:"
                   + "|".join(sorted(STATES, key=len, reverse=True)) + r"))\b")


def read_date(text, today):
    """Find a posting date such as 12/24/2026, Dec 24, 2026 Dec, 24 or 3 days ago."""
    text = " ".join(text.split())
    if re.search(r"\b(just posted|posted today|new today|(\d+|an?) (hour|hr|minute|min)s? ago)\b", text, re.I):
        return today
    if re.search(r"\byesterday\b", text, re.I):
        return today - timedelta(days=1)
    if m := re.search(r"\b(\d+|an?)\+? (day|week|month|year)s? ago\b", text, re.I):
        count = int(m[1]) if m[1].isdigit() else 1
        return today - timedelta(days=min(count, 99) * {"day": 1, "week": 7, "month": 30, "year": 365}[m[2].lower()])
    try:
        if m := re.search(r"\b(\d{1,2})/(\d{1,2})/(20\d\d)\b", text):
            return date(int(m[3]), int(m[1]), int(m[2]))
        if m := re.search(r"\b(20\d\d)-(\d\d)-(\d\d)(?!\d)", text):
            return date(int(m[1]), int(m[2]), int(m[3]))
        if m := re.search(r"\b(\d{1,2}) (" + "|".join(MONTHS) + r")[a-z]*\.?,? (20\d\d)\b", text, re.I):
            return date(int(m[3]), MONTHS.index(m[2].lower()) + 1, int(m[1]))
        if m := re.search(r"\b(" + "|".join(MONTHS) + r")[a-z]*\.?,? (\d{1,2})\b(?:, ?(20\d\d))?", text, re.I):
            month = MONTHS.index(m[1].lower()) + 1
            found = date(int(m[3] or today.year), month, int(m[2]))
            return found if m[3] or found <= today else found.replace(year=today.year - 1)
    except ValueError:
        pass
    return None


def read_place(text):
    m = PLACE.search(text)
    return f"{m[1].strip()}, {STATES.get(m[2].lower(), m[2])}" if m else ""


def robots_allow(api, url):
    """Follow the site's robots.txt, the file that says which pages automated tools may read."""
    root = "{0.scheme}://{0.netloc}".format(urlparse(url))
    if root not in ROBOTS:
        ROBOTS[root] = read_robots(api, root)
    rules = ROBOTS[root]
    return rules if isinstance(rules, bool) else rules.can_fetch("RoleHook", url)


ROBOTS = {}


def read_robots(api, root):
    response = api.get(root + "/robots.txt", timeout=20000)
    if response.status in (404, 410):
        return True
    if not response.ok:
        return False
    rules = RobotFileParser()
    rules.parse(response.text().splitlines())
    return rules


# Goes to the next page of jobs. Only looks after the first job, so it can't press an unrelated arrow.
NEXT = r"""pattern => {
  const jobs = [...document.querySelectorAll('a[href]')].filter(a => new RegExp(pattern).test(a.href));
  if (!jobs.length) return false;
  const says = e => (e.innerText || '').trim().replace(/\s+/g, ' ');
  const ok = e => e.getClientRects().length && !e.disabled && e.getAttribute('aria-disabled') !== 'true' && !/disabled/.test(e.className)
    && (jobs[0].compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING);
  const all = [...document.querySelectorAll('a, button, [role="button"], [class*="page" i]'),
    ...[...document.querySelectorAll('div, span, li')].filter(e => !e.children.length && /^next\W*$/i.test(says(e)))].filter(ok);
  const go = all.find(e => e.rel === 'next')
    || all.find(e => /^(next( page)?|(load|view|show|see)( \d+)? more( jobs| results)?)\W*$/i.test(says(e)))
    || all.find(e => /^(go to )?next( page)?$/i.test(e.getAttribute('aria-label') || '')) || all.find(e => /^[›»>]$/.test(says(e)));
  if (!go) return false;
  go.click();
  return true;
}"""


def read_cards(page, pattern):
    """Jobs on the page, including any inside an embedded frame."""
    cards = {}
    for frame in page.frames:
        try:
            for card in frame.evaluate(CARDS, pattern):
                cards.setdefault(card["url"], card)
        except Exception:
            pass  # the frame is still loading or has gone away
    return list(cards.values())


def addresses(portal, keyword):
    """The page to start from, or one page per job title for portals that need a title in the address."""
    url = portal["url"]
    if "{q}" not in url and "{k}" not in url:
        return [url]
    titles = [norm(t) for t in keyword.split(",") if norm(t)][:3]
    return [url.replace("{q}", t.replace(" ", "-")).replace("{k}", quote(t)) for t in titles]


def search_portal(portal, today, keyword=""):
    """Read one portal's recent jobs. Returns (jobs, message)."""
    found, deadline = {}, time.time() + MAX_SECONDS
    starts = addresses(portal, keyword)
    if not starts:
        return [], "Needs a job title to search"
    try:
        with sync_playwright() as p:
            browser = open_browser(p, headless=True)
            page = browser.new_page()
            if not robots_allow(page.request, starts[0]):
                return [], "The site doesn't allow automated reading"
            for start_url in starts:
                page.goto(start_url, wait_until="domcontentloaded", timeout=45000)
                message = read_pages(page, portal, found, today, deadline)
            return list(found.values()), message
    except Exception as error:
        print(f"Could not search {portal['name']}:", error)
        return list(found.values()), "Stopped early. Open it yourself to see more" if found else "Couldn't read it. Open it yourself"


def read_pages(page, portal, found, today, deadline):
    """Read page after page into found, until the jobs get too old or run out. Returns a message."""
    for number in range(1, MAX_PAGES + 1):
        new = []
        for _ in range(20):  # wait up to 10 seconds for jobs we haven't seen
            new = [c for c in read_cards(page, portal["link"]) if c["url"] not in found]
            if new:
                break
            page.wait_for_timeout(500)
        if not new:
            return "" if found else "Found no jobs. Open it yourself to check"
        recent = False
        for card in new:
            rest = card["text"].replace(card["title"], " ", 1)
            posted = read_date(rest, today)
            age = (today - posted).days if posted else None
            recent = recent or age is None or age <= DAYS
            found[card["url"]] = {"title": card["title"], "place": read_place(rest), "url": card["url"],
                                  "portal": portal["name"], "age": age}
        if not recent:  # everything on this page is too old, so later pages will be too
            return ""
        if time.time() > deadline or number == MAX_PAGES:
            break
        page.wait_for_timeout(1000)  # go easy on the site
        if portal.get("next"):
            answer = page.goto(portal["next"].format(n=number + 1), wait_until="domcontentloaded", timeout=45000)
            if answer and answer.status == 404:
                return ""
        else:
            clicked = False
            for frame in page.frames:
                try:
                    clicked = clicked or frame.evaluate(NEXT, portal["link"])
                except Exception:
                    clicked = True  # the page moved on while clicking
            if not clicked:
                return ""
    return f"Read the first {number} pages only"


# ---------- checking which portals can be searched ----------

LINKS = """() => [...document.querySelectorAll('a[href]')].map(a => [a.href, (a.innerText || '').trim().slice(0, 200)])"""
JOB_WORD = r"(?:tech-|open-|current-)?(?:jobs?|positions?|openings?|vacanc(?:y|ies)|opportunit(?:y|ies)|requisitions?|careers?)(?:-(?:openings?|details?|description|posting|view))?"
JOB_ID = r"(?=[^#]*(?:\d{3}|[a-z0-9]{15}))"        # an id number or code
JOB_SLUG = r"(?=[^#/?]*(?:[a-z0-9]+-){2}[a-z0-9])"   # words-joined-like-this
HUMAN = re.compile(r"(confirm|verify)( that)? you('| a)re( a)? human|are you a robot|checking your browser|security check|access denied", re.I)
BANS = re.compile(r"\b(robots?|spiders?|crawlers?|crawling|scrap(e|es|er|ers|ing)|data[- ]?min(e|ing)|"
                  r"automated (means|access|tools?|systems?|devices?|process\w*|quer\w+|scripts?|programs?|software))\b", re.I)
SEE_JOBS = re.compile(r"((search|view|browse|see|find|explore|all|our|open|current|available|it|tech)\s+)*"
                      r"(jobs?|job (openings?|search|board|listings?|opportunities)|openings|open positions|positions|opportunities)\W*", re.I)


def job_pattern(links):
    """Find the group of links that look like jobs. Returns what their addresses have in common, or None."""
    groups = {}
    for href, text in links:
        parts = urlparse(href)
        if parts.scheme not in ("http", "https"):
            continue
        base, segments = f"{parts.scheme}://{parts.netloc}/", [x for x in parts.path.split("/") if x]
        if m := re.search(r"[?&]((?:gh_)?j(?:ob)?_?id|job|req(?:uisition)?_?id)=\w{2,}", href, re.I):
            groups.setdefault(re.escape(href.split("?")[0]) + r"\?.*" + re.escape(m[1]) + r"=\w{2}", set()).add(href)
            continue
        spots = [i for i, x in enumerate(segments[:-1]) if re.fullmatch(JOB_WORD, x, re.I)]
        if not spots:
            continue
        start = base + "/".join(segments[:spots[-1] + 1]) + "/"
        rest = href[len(start):]
        if re.match(JOB_ID, rest, re.I):
            groups.setdefault(re.escape(start) + JOB_ID, set()).add(href)
        elif "career" not in segments[spots[-1]].lower() and re.match(JOB_SLUG, rest, re.I):
            groups.setdefault(re.escape(start) + JOB_SLUG, set()).add(href)
    best = max(groups, key=lambda g: len(groups[g]), default=None)
    return best if best and len(groups[best]) >= 3 else None


def all_links(page):
    links = []
    for frame in page.frames:
        try:
            links += frame.evaluate(LINKS)
        except Exception:
            pass
    return links


def wait_for_jobs(page):
    for _ in range(24):  # up to 12 seconds
        if pattern := job_pattern(all_links(page)):
            return pattern
        page.wait_for_timeout(500)
    return None


def terms_problem(page, links):
    """Read the site's terms of use. Returns a reason not to search it, or an empty string."""
    for href, text in links:
        if re.search(r"\bterms\b|legal notice|conditions of use", text + " " + href.replace("-", " "), re.I) \
                and not re.search(r"sms|privacy|\.pdf", text + href, re.I) and href.startswith("http"):
            answer = page.goto(href, wait_until="domcontentloaded", timeout=30000)
            page.wait_for_timeout(1500)
            if not answer or not answer.ok:
                return "Couldn't read its terms"
            if m := BANS.search(page.inner_text("body")):
                return f'Its terms mention "{m[0].lower()}", so automated searching may not be allowed'
            return ""
    return ""


def check_portal(name, url, today):
    """Can RoleHook search this portal? Returns what to save about it."""
    no = lambda why: {"status": "manual", "message": why}
    try:
        with sync_playwright() as p:
            page = open_browser(p, headless=True).new_page()
            url_now = addresses({"url": url}, "engineer")[0]
            if not robots_allow(page.request, url_now):
                return no("The site doesn't allow automated reading")
            page.goto(url_now, wait_until="domcontentloaded", timeout=45000)
            pattern = wait_for_jobs(page)
            if not pattern:  # maybe the jobs are one click away
                here = page.url.split("#")[0]
                hop = next((h for h, t in all_links(page) if h.startswith("http") and SEE_JOBS.fullmatch(t)
                            and h.split("#")[0] != here), None)
                if hop and "jobdiva.com" not in hop:
                    if not robots_allow(page.request, hop):
                        return no("The site doesn't allow automated reading")
                    page.goto(hop, wait_until="domcontentloaded", timeout=45000)
                    pattern, url = wait_for_jobs(page), hop
                elif hop:
                    return no("Uses JobDiva")
            if "jobdiva.com" in " ".join([f.url for f in page.frames]):
                return no("Uses JobDiva")
            if not pattern:
                return no("Asks you to confirm you're human" if HUMAN.search(page.inner_text("body")) else "Couldn't find its job list")
            if not robots_allow(page.request, page.url):  # it may have sent us to another site
                return no("The site doesn't allow automated reading")
            cards = read_cards(page, pattern)
            if len(cards) < 3:
                return no("Couldn't read its job titles")
            dated = sum(read_date(c["text"].replace(c["title"], " ", 1), today) is not None for c in cards)
            if why := terms_problem(page, all_links(page)):
                return no(why)
            return {"status": "works" if dated * 2 >= len(cards) else "nodates", "message": "", "url": url, "link": pattern,
                    "example": cards[0]["title"]}
    except Exception as error:
        print(f"Could not check {name}:", error)
        return no("Didn't open, or took too long")


def portal_list():
    """Portals to search, and the rest with the reason each one is manual."""
    saved, searched, manual = load().get("portals", {}), list(SEARCHED), []
    for name, url, note in OPEN_YOURSELF:
        result = saved.get(name)
        if not note and result and result["status"] != "manual":
            searched.append({"name": name, "url": result["url"], "link": result["link"], "next": None,
                             "dated": result["status"] == "works"})
        else:
            opened = url.replace("/q-{q}", "").replace("{k}", "")
            manual.append((name, opened, note or (result["message"] if result else "Not tested yet")))
    return searched, manual


WORK = {"doing": "", "done": 0, "total": 0, "unit": "portals"}  # the check or search running now


def in_background(doing, items, do_one, finish):
    """Run do_one on each item, a few at a time, without holding up the page."""
    with LOCK:
        if WORK["doing"]:
            return False
        WORK.update(doing=doing, done=0, total=len(items), unit="portals")

    def one(item):
        try:
            return do_one(item)
        finally:
            with LOCK:
                WORK["done"] += 1

    def run():
        try:
            with ThreadPoolExecutor(AT_ONCE) as pool:
                finish(list(pool.map(one, items)))
        finally:
            WORK["doing"] = ""
    threading.Thread(target=run, daemon=True).start()
    return True


def matches(job, keyword, place):
    """keyword: every word must be in the title. Commas separate different titles."""
    title, words = norm(job["title"]).split(), [norm(k).split() for k in keyword.split(",") if norm(k)]
    if words and not any(all(any(t.startswith(w) for t in title) for w in option) for option in words):
        return False
    place = norm(STATES.get(place.strip().lower(), place))
    if not place:
        return True
    where = norm(job["place"]).split()
    if len(place) == 2:
        return place in where
    return place in " ".join(where) or place in norm(job["title"])


def combine(portals, results, keyword, place):
    """Merge every portal's jobs into one list: newest first, then jobs with no date."""
    jobs, report = [], []
    for portal, (found, message) in zip(portals, results):
        good = [j for j in found if (j["age"] is None or j["age"] <= DAYS) and matches(j, keyword, place)]
        listed = {j["url"] for j in jobs}
        jobs += [j for j in good if j["url"] not in listed]
        report.append({"name": portal["name"], "count": len(good), "read": len(found), "message": message})
    return newest_first(jobs), report


def newest_first(jobs):
    """Drop jobs that turned out to be too old, and put the rest in order. Jobs with no date go last."""
    jobs = [j for j in jobs if j["age"] is None or j["age"] <= DAYS]
    for job in jobs:
        age = job["age"]
        job["when"] = "" if age is None else "Today" if age <= 0 else "1 day ago" if age == 1 else f"{age} days ago"
    return sorted(jobs, key=lambda j: (j["age"] is None, j["age"] or 0))


# ---------- match score ----------
# Worked out on your computer. Nothing is sent anywhere.

MAX_SCORES = 60  # most job descriptions to read per search

# One skill per entry, with other names for it after |. A leading = means capitals matter.
SKILLS = """Java;JavaScript|ecmascript;TypeScript;Python;C#|c sharp;C++;=C language|C programming;Golang|go lang;Ruby;Ruby on Rails|rails;PHP;
Scala;Kotlin;=Swift;Objective-C;Perl;=Rust;Bash|shell script|shell scripting;PowerShell;SQL;PL/SQL|plsql;T-SQL|tsql;HTML|html5;CSS|css3;=SAS;MATLAB;COBOL;VBA;
React|react.js|reactjs;React Native;Angular|angularjs|angular.js;Vue|vue.js|vuejs;Next.js|nextjs;Node.js|nodejs|node js;Express.js|expressjs;jQuery;Redux;Webpack;Bootstrap;Tailwind;
Spring Boot|springboot;=Spring|spring framework|spring mvc;Hibernate;J2EE|java ee|jakarta ee;JPA;JUnit;Maven;Gradle;.NET|dotnet|.net core|asp.net;Entity Framework;Django;Flask;FastAPI;Laravel;GraphQL;
=REST|restful|rest api|rest apis;=SOAP;Microservices|micro services|microservice;Kafka;RabbitMQ;ActiveMQ;gRPC;OAuth|oauth2;WebSphere;WebLogic;Tomcat;Nginx;
AWS|amazon web services;Azure;GCP|google cloud;AWS Lambda;EC2;S3;Docker|containerization;Kubernetes|k8s|eks|aks|gke;OpenShift;Terraform;CloudFormation;Ansible;=Puppet;=Chef;Jenkins;GitLab;GitHub;=Git;Bitbucket;
CI/CD|ci cd|continuous integration;DevOps;SRE|site reliability;ArgoCD|argo cd;Helm;Prometheus;Grafana;Splunk;Datadog;New Relic;Dynatrace;ELK|elastic stack|kibana;Linux|rhel|red hat|ubuntu;Unix;Windows Server;VMware|vsphere;Hyper-V;Citrix;
Oracle;MySQL;PostgreSQL|postgres;SQL Server|ms sql|mssql;MongoDB;DynamoDB;Cassandra;Redis;Elasticsearch;DB2;Snowflake;Redshift;BigQuery;Databricks;Teradata;NoSQL;Neo4j;
Spark|pyspark|apache spark;Hadoop;Hive;Airflow;=dbt;ETL|elt;Informatica;Talend;SSIS;SSRS;SSAS;Data warehousing|data warehouse;Data modeling|data modelling;Data pipelines|data pipeline;Data governance;
Tableau;Power BI|powerbi;Looker;Qlik|qlikview|qlik sense;=Excel;Data analysis|data analytics;Statistics|statistical analysis;Machine learning;Deep learning;NLP|natural language processing;Computer vision;TensorFlow;PyTorch;scikit-learn|sklearn;Pandas;NumPy;
Generative AI|genai|gen ai;LLM|llms|large language models;RAG|retrieval augmented generation;LangChain;MLOps;Prompt engineering;
Selenium;Cypress;Playwright;Appium;Postman;Cucumber|bdd;TestNG;JMeter;LoadRunner;Test automation|automation testing|automated testing;Manual testing;Regression testing;UAT|user acceptance testing;Quality assurance|qa testing;TDD|test driven development;
iOS;Android;Flutter;Xamarin;Figma;Sketch;UX design|user experience;UI design|user interface design;Wireframing|wireframes;Photoshop|adobe creative suite;Accessibility|wcag;
Agile;Scrum;Kanban;SAFe;Waterfall;Jira;Confluence;Azure DevOps;ServiceNow;SDLC;ITIL;Project management;Program management;PMP;Product management;Stakeholder management;Risk management;Change management;
Business analysis|business analyst;Requirements gathering|gathering requirements|business requirements;User stories|user story;Process improvement;Visio;SharePoint;Microsoft 365|office 365|m365;
Salesforce|sfdc;Apex code|apex classes;Lightning Web Components|lwc;=SAP;SAP S/4HANA|s/4hana|s4hana;ABAP;SAP FICO|fico;Workday;PeopleSoft;Oracle EBS|e-business suite;NetSuite;Dynamics 365|d365;MuleSoft;Boomi;Pega;Guidewire;Appian;UiPath|robotic process automation;Power Automate;Power Apps|powerapps;
Networking|tcp/ip;Cisco|ccna|ccnp;Routing and switching|routing & switching;Firewalls|firewall|palo alto|fortinet;VPN;DNS;SD-WAN;Load balancing|f5;Active Directory|entra id|azure ad;Okta;IAM|identity and access management;SIEM;Penetration testing;Vulnerability management;Incident response;=NIST;SOC 2;ISO 27001;PCI DSS|pci;HIPAA;GDPR;Cybersecurity|information security;CISSP;
Help desk|helpdesk|service desk;Technical support|desktop support;Troubleshooting;Technical writing;Customer service;Data entry;Account management;Salesforce CRM|crm;Recruiting|talent acquisition;Payroll;Accounts payable;Accounts receivable;General ledger;GAAP;QuickBooks;Financial analysis;Financial reporting;Budgeting;Forecasting;Auditing;Tax;AML|anti-money laundering;KYC;Compliance;Procurement;Supply chain;Logistics;Inventory management;Lean;Six Sigma;AutoCAD;SolidWorks;Revit;PLC;GMP;Clinical trials;EHR|emr;Epic"""


def skill_pattern(entry):
    names = [n.strip() for n in entry.split("|")]
    parts = []
    for n in names:
        exact, n = n.startswith("="), n.lstrip("=")
        body = re.escape(n).replace(r"\ ", r"[\s-]+")
        if n == "Excel":
            body += r"(?!\s+(?:in|at|as)\b)"
        parts.append(body if exact else f"(?i:{body})")
    return names[0].lstrip("="), re.compile(r"(?<![\w.#+-])(?:" + "|".join(parts) + r")(?![\w#+]|-\w)")


SKILL_LIST = [skill_pattern(e) for e in SKILLS.replace("\n", "").split(";") if e.strip()]

FLAGS = [
    (r"\bU\.?S\.? citizen(ship)?\b|\bcitizens? only\b", "Mentions US citizenship"),
    (r"\b(security|secret|public trust|ts/sci)\b.{0,20}\bclearance\b|\bTS/SCI\b", "Mentions a security clearance"),
    (r"\b(no|not|unable to|cannot|can't|without)\b.{0,40}\b(sponsor\w*|h-?1b)\b", "May not sponsor visas"),
    (r"\bW-?2\s+only\b|\bonly\s+(on\s+)?W-?2\b", "W2 only"),
    (r"\bno\s+(C2C|corp[- ]to[- ]corp|third part(y|ies))\b|\b(C2C|corp[- ]to[- ]corp)\b.{0,25}\bnot\b", "No corp-to-corp"),
    (r"\blocal (candidates?|only)\b|\bmust be local\b", "Local candidates only"),
]
OPTIONAL = re.compile(r"\b(preferred|nice[- ]to[- ]have|a plus|bonus|desired|desirable|good to have)\b", re.I)
HEADING = re.compile(r"\b(required|requirements?|must[- ]have|qualifications?|responsibilities|duties|skills|about|benefits|what you|experience)\b", re.I)
DEGREES = [(4, r"\bPh\.?D|\bdoctorate"), (3, r"\bmaster[’']?s\b|\bmaster of\b|\bM\.S\.|\bMS in\b|\bM\.?Tech\b|\bMBA\b|\bMCA\b"),
           (2, r"\bbachelor|\bB\.S\.|\bBS\b|\bB\.A\.|\bBA in\b|\bB\.?Tech\b|\bB\.E\.|\bBCA\b"), (1, r"\bassociate[’']?s?\s+degree")]
MONTH = r"(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*,?\s*|(\d{1,2})/)?"
SPAN = re.compile(MONTH + r"((?:19|20)\d\d)\s*(?:-|–|—|to|until)\s*(?:" + MONTH + r"((?:19|20)\d\d)|(present|current|now|today))", re.I)
YEARS = re.compile(r"(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*\d{1,2}\s*\+?\s*)?(?:years?|yrs?)\b", re.I)
NOT_TITLE = set("a an and at c2c for hybrid i ii iii iv in jr junior lead local lead level of on only onsite or remote senior sr staff the to us usa v w2 with".split())

RESUME = {"key": None, "text": "", "problem": ""}


def resume_text():
    """Read the words in the saved resume. Returns (text, problem)."""
    path = load()["profile"].get("resume")
    if not path or not Path(path).exists():
        return "", "Add your resume to see match scores."
    key = (path, Path(path).stat().st_mtime)
    if RESUME["key"] != key:
        text, problem = "", ""
        try:
            if path.lower().endswith(".pdf"):
                from pypdf import PdfReader
                text = "\n".join(p.extract_text() or "" for p in PdfReader(path).pages)
            elif path.lower().endswith(".docx"):
                with zipfile.ZipFile(path) as z:
                    xml = z.read("word/document.xml").decode("utf-8")
                xml = re.sub(r"<w:(tab|br)\b[^>]*>", " ", xml.replace("</w:p>", "\n"))
                text = html.unescape(re.sub(r"<[^>]+>", "", xml))
            else:
                problem = "Save your resume as a PDF or .docx to see match scores."
        except ImportError:
            problem = "To score a PDF resume, stop RoleHook, run: pip install pypdf, then start it again."
        except Exception as error:
            print("Could not read resume:", error)
            problem = "Couldn't open your resume. Try saving it again as a PDF or .docx."
        if not problem and len(text.split()) < 50:
            problem = "Your resume has almost no readable text. It may be a scanned picture, and employers' software may not read it either."
        if "pip install" in problem:
            return "", problem  # try again next time
        RESUME.update(key=key, text="" if problem else text, problem=problem)
    return RESUME["text"], RESUME["problem"]


def find_skills(text):
    return {name for name, pattern in SKILL_LIST if pattern.search(text)}


def distinct_skills(text):
    """Like find_skills, but 'Spring Boot' counts once, not as 'Spring' as well."""
    spans = [(m.start(), m.end(), name) for name, pattern in SKILL_LIST for m in pattern.finditer(text)]
    return {name for a, b, name in spans if not any(c <= a and b <= d and d - c > b - a for c, d, _ in spans)}


def wanted_skills(title, description):
    """Skills in a job description and how much each one counts: title 2, required 1, nice to have 0.5."""
    wanted, optional = {}, False
    for line in description.splitlines():
        if len(line) < 70 and (HEADING.search(line) or OPTIONAL.search(line)):
            optional = bool(OPTIONAL.search(line))
        weight = 0.5 if optional or OPTIONAL.search(line) else 1
        for name in distinct_skills(line):
            wanted[name] = max(wanted.get(name, 0), weight)
    for name in distinct_skills(title):
        wanted[name] = 2
    return wanted


def years_worked(text, today):
    """Years of work in a resume, from its job dates or a line such as '8+ years of experience'."""
    months, in_education = set(), False
    for line in text.splitlines():
        if len(line.split()) <= 5 and re.search(r"\beducation\b", line, re.I):
            in_education = True
        elif len(line.split()) <= 5 and re.search(r"\b(experience|employment|work history|projects|skills)\b", line, re.I):
            in_education = False
        if in_education:
            continue
        for m in SPAN.finditer(line):
            def month(name, number, default):
                return MONTHS.index(name.lower()) + 1 if name else min(max(int(number), 1), 12) if number else default
            start = int(m[3]) * 12 + month(m[1], m[2], 1)
            end = today.year * 12 + today.month if m[7] else int(m[6]) * 12 + month(m[4], m[5], 12)
            if 0 <= end - start < 600:
                months.update(range(start, min(end, today.year * 12 + today.month) + 1))
    said = [int(m[1]) for m in YEARS.finditer(text) if "experience" in text[m.end():m.end() + 60].lower() and int(m[1]) <= 45]
    return max([round(len(months) / 12, 1)] + said)


def years_wanted(description):
    found = [int(m[1]) for m in YEARS.finditer(description)
             if "experience" in description[max(0, m.start() - 60):m.end() + 80].lower() and 0 < int(m[1]) <= 20]
    return max(found, default=0)


def degree(text, pick):
    levels = [level for level, pattern in DEGREES if re.search(pattern, text, re.I)]
    return pick(levels) if levels else 0


def score_job(title, description, resume, today):
    """Estimate how well a resume fits a job. Returns the score and the reasons for it."""
    wanted, have = wanted_skills(title, description), find_skills(resume)
    flags = [label for pattern, label in FLAGS if re.search(pattern, title + "\n" + description, re.I)]
    order = sorted(wanted, key=lambda n: (-wanted[n], n))
    result = {"score": None, "have": [n for n in order if n in have], "missing": [n for n in order if n not in have and wanted[n] >= 1],
              "nice": [n for n in order if n not in have and wanted[n] < 1], "flags": flags, "parts": []}
    if len(wanted) < 3:
        return result | {"why": "This post names too few skills to give a fair score. Read it yourself."}
    skills = sum(w for n, w in wanted.items() if n in have) / sum(wanted.values())
    parts = [("Skills", 40, skills,
              f"{len(result['have'])} of {len(wanted)} skills found in your resume")]
    if need := years_wanted(description):
        got = years_worked(resume, today)
        related = min(1, skills * 2)  # years in a different field count for less
        parts.append(("Experience", 30, min(1, got / need) * related, f"Asks for {need}+ years. Your resume shows about {got:g}"
                      + (", counted for less because few skills match" if related < 1 else "")))
    words = {w for w in norm(re.split(r"[|(\[{]| [-–—] ", title)[0]).split() if w not in NOT_TITLE and not w.isdigit()}
    if words:
        lines = [set(norm(line).split()) for line in resume.splitlines() if len(line) < 120]
        close = max((len(words & line) / len(words) for line in lines), default=0)
        parts.append(("Job title", 15, close, "Close to a title in your resume" if close >= .6 else "Different from the titles in your resume"))
    if need := degree(description, min):
        got = degree(resume, max)
        equal = re.search(r"\bor equivalent\b|\bequivalent (work |practical )?experience\b", description, re.I)
        parts.append(("Education", 10, 1 if got >= need else .6 if equal else .2,
                      "Meets the degree it asks for" if got >= need else "Asks for a degree, or equal experience" if equal else "Asks for a degree not found in your resume"))
    checks = [re.search(r"\S+@\S+\.\w+", resume), re.search(r"\b(experience|employment)\b", resume, re.I),
              re.search(r"\bskills\b", resume, re.I), re.search(r"\beducation\b", resume, re.I)]
    clear = sum(map(bool, checks)) / 4
    parts.append(("Easy to read", 5, clear, "Software can find your main sections" if clear == 1 else "Add clear Skills, Experience and Education headings, and your email"))
    total = sum(weight for _, weight, _, _ in parts)
    result["score"] = round(100 * sum(weight * value for _, weight, value, _ in parts) / total)
    result["parts"] = [{"name": n, "value": round(v * 100), "note": note} for n, _, v, note in parts]
    return result | {"why": ""}


def score_all(jobs):
    resume, problem = resume_text()
    for job in jobs:
        if problem or not job.get("description"):
            job["match"] = {"score": None, "flags": [], "why": problem or job.get("unread") or "Not read yet."}
        else:
            job["match"] = score_job(job["title"], job["description"], resume, date.today())


# Finds the job description and, where the site gives it to search engines, the real posting date.
READ_JOB = r"""() => {
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const all = [JSON.parse(s.textContent)].flat().flatMap(x => x['@graph'] || x);
      const job = all.find(x => [x['@type']].flat().includes('JobPosting'));
      if (job && job.description) {
        const box = new DOMParser().parseFromString(job.description, 'text/html');
        const inner = /<\w/.test(box.body.textContent) ? new DOMParser().parseFromString(box.body.textContent, 'text/html') : box;
        inner.querySelectorAll('p, li, br, div, h1, h2, h3, h4, h5, tr').forEach(e => e.append('\n'));
        return {text: inner.body.textContent + '\n' + [job.qualifications, job.skills, job.experienceRequirements].filter(x => typeof x === 'string').join('\n'),
                posted: job.datePosted || ''};
      }
    } catch (e) {}
  }
  const main = document.querySelector('main, [role="main"], article') || document.body;
  const copy = main.innerText.length > 400 ? main : document.body;
  return {text: copy.innerText, posted: ''};
}"""


def read_jobs(jobs, today):
    """Open each job's page, one at a time, and keep its description. All jobs here come from one portal."""
    try:
        with sync_playwright() as p:
            page = open_browser(p, headless=True).new_page()
            for job in jobs:
                try:
                    if not robots_allow(page.request, job["url"]):
                        job["unread"] = "This site doesn't allow automated reading of its job pages."
                        continue
                    page.goto(job["url"], wait_until="domcontentloaded", timeout=30000)
                    best = {"text": "", "posted": ""}
                    for _ in range(12):  # up to 6 seconds for the description to appear
                        for frame in page.frames:
                            try:
                                got = frame.evaluate(READ_JOB)
                                if got["posted"] or len(got["text"]) > len(best["text"]):
                                    best = got
                            except Exception:
                                pass
                        if best["posted"] or len(best["text"]) > 1200:
                            break
                        page.wait_for_timeout(500)
                    if len(best["text"]) < 300:
                        job["unread"] = "Couldn't read the job description. Open the post to check it."
                    else:
                        job["description"] = best["text"][:15000]
                        if job["age"] is None and (posted := read_date(best["posted"], today)):
                            job["age"] = (today - posted).days
                except Exception as error:
                    print("Could not read", job["url"], error)
                    job["unread"] = "Couldn't open the job page. Open the post to check it."
                finally:
                    with LOCK:
                        WORK["done"] += 1
                page.wait_for_timeout(700)  # go easy on the site
    except Exception as error:
        print("Could not read job pages:", error)
        for job in jobs:
            job.setdefault("unread", "Couldn't read the job description.")


# ---------- filling in forms ----------

def find_answer(label, profile, answers):
    key = norm(label)
    if key in answers:
        return answers[key]["answer"]
    for pattern, field in LABEL_RULES:
        if re.fullmatch(pattern, key):
            if field == "full_name":
                return " ".join(filter(None, [profile.get("first_name"), profile.get("last_name")]))
            return profile.get(field, "")
    return ""


# Tags every visible form field with an id and works out which question it belongs to.
SCAN = r"""() => {
  const text = e => (e ? e.innerText || e.textContent || '' : '').trim();
  const shown = e => e.type === 'file' || !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length);
  const own = e => {
    const by = (e.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean)
      .map(i => text(document.getElementById(i))).join(' ').trim();
    return (e.labels && e.labels.length ? text(e.labels[0]) : '') || by || e.getAttribute('aria-label') || '';
  };
  const group = e => {
    const lever = e.closest('.application-question');
    const set = e.closest('fieldset');
    const box = e.closest('[role="group"][aria-labelledby]');  // Greenhouse uploads
    return (lever && text(lever.querySelector('.application-label'))) || (set && text(set.querySelector('legend')))
      || (box && text(document.getElementById(box.getAttribute('aria-labelledby')))) || '';
  };
  const out = [], groups = {};
  let n = 0;
  for (const e of document.querySelectorAll('input, textarea, select')) {
    const type = e.tagName === 'INPUT' ? e.type : e.tagName.toLowerCase();
    if (['hidden', 'submit', 'button', 'search', 'password', 'reset', 'image'].includes(type)) continue;
    if (e.disabled || !shown(e) || e.getAttribute('aria-hidden') === 'true' || /captcha/i.test(e.name + e.id)) continue;
    const id = 'f' + n++;
    e.setAttribute('data-helper-id', id);
    if (type === 'radio' || type === 'checkbox') {
      const key = type + (e.name || id);
      if (!groups[key]) {
        groups[key] = {id, kind: type, label: group(e) || own(e), hint: (e.id + ' ' + e.name).toLowerCase(), options: [], ids: [], value: ''};
        out.push(groups[key]);
      }
      groups[key].options.push(own(e) || e.value);
      groups[key].ids.push(id);
      if (e.checked) groups[key].value = 'chosen';
      continue;
    }
    // Greenhouse menus carry an invisible second box. It isn't a question.
    if (type !== 'file' && !own(e) && e.tabIndex < 0) continue;
    const combo = e.getAttribute('role') === 'combobox';
    let value = e.value;
    if (combo) {
      const box = e.closest('[class*="control"]');
      const picked = box && box.querySelector('[class*="single-value"], [class*="multi-value"]');
      value = picked ? text(picked) : '';
    }
    out.push({
      id, kind: combo ? 'combobox' : type,
      label: (type === 'file' ? group(e) : '') || own(e) || group(e) || e.placeholder || (e.name || e.id).replace(/_/g, ' '),
      hint: (e.id + ' ' + e.name).toLowerCase(), value,
      options: type === 'select' ? [...e.options].filter(o => o.value).map(o => o.text.trim()) : []
    });
  }
  return out;
}"""


def choose(options, answer):
    """Index of the option matching the answer exactly, otherwise None."""
    hits = [i for i, option in enumerate(options) if norm(option) == norm(answer)]
    return hits[0] if hits else None


def fill_one(frame, field, answer):
    box = frame.locator(f'[data-helper-id="{field["id"]}"]')
    kind = field["kind"]
    if kind == "select":
        i = choose(field["options"], answer)
        if i is None:
            return False
        box.select_option(label=field["options"][i])
        return True
    if kind in ("radio", "checkbox"):
        i = choose(field["options"], answer)
        if i is None:
            return False
        frame.locator(f'[data-helper-id="{field["ids"][i]}"]').check(force=True)
        return True
    if kind == "combobox":
        box.click()
        box.press_sequentially(answer, delay=20)
        options = frame.get_by_role("option")
        try:
            options.first.wait_for(timeout=4000)
            texts = [re.sub(r"\s*\(?\+[\d\s-]+\)?$", "", t) for t in options.all_inner_texts()]  # "United States +1"
            i = choose(texts, answer)
            if i is None:
                starts = [n for n, t in enumerate(texts) if norm(t).startswith(norm(answer))]
                i = starts[0] if len(starts) == 1 else None
            if i is not None:
                options.nth(i).click()
                return True
        except Exception:
            pass
        box.fill("")
        box.press("Escape")
        return False
    box.fill(answer)
    return True


def fill_form(page, profile, answers):
    """Fill every form on the page. Returns (filled labels, questions left for the user)."""
    filled, left = [], []
    for frame in page.frames:
        try:
            fields = frame.evaluate(SCAN)
        except Exception:
            continue  # e.g. a frame that is still loading or has gone away
        # Resume last: some sites re-draw the form after an upload.
        for field in sorted(fields, key=lambda f: f["kind"] == "file"):
            label = " ".join(field["label"].replace("*", " ").replace("✱", " ").split())
            if not label:
                continue
            if field["kind"] == "file":
                is_resume = "resume" in field["hint"] or re.search(r"\b(resume|résumé|cv)\b", label.lower())
                resume = profile.get("resume")
                if is_resume and resume and Path(resume).exists():
                    frame.locator(f'[data-helper-id="{field["id"]}"]').set_input_files(resume)
                    filled.append("Resume")
                else:
                    left.append({"question": label, "options": [], "save": False})
                continue
            if field["value"]:
                continue  # already answered, don't overwrite
            personal = bool(PERSONAL.search(norm(label)) or PERSONAL_HINT.search(field["hint"]))
            answer = "" if personal else find_answer(label, profile, answers)
            ok = False
            if answer:
                try:
                    ok = fill_one(frame, field, answer)
                except Exception:
                    ok = False
            if ok:
                filled.append(label)
            else:
                left.append({"question": label, "options": field["options"][:12], "save": not personal})
    return filled, left


def open_browser(p, headless=False):
    headless = headless or os.environ.get("HELPER_HEADLESS") == "1"
    try:
        return p.chromium.launch(channel="chrome", headless=headless)  # your normal Chrome, if installed
    except Exception:
        return p.chromium.launch(headless=headless)


def has_form(page):
    """True once the page shows an application form: an email box and somewhere to attach a resume."""
    for frame in page.frames:
        try:
            if frame.evaluate("""() => !!document.querySelector('input[type=file]') &&
                [...document.querySelectorAll('input')].some(e => e.type !== 'hidden' && /e-?mail/i.test(e.type + e.name + e.id)
                    && e.getClientRects().length)"""):
                return True
        except Exception:
            pass
    return False


def run_job(job_id, url):
    """Open a job and keep watching its window. Fill in the form once, when it appears."""
    try:
        with sync_playwright() as p:
            browser = open_browser(p)
            context = browser.new_context(no_viewport=True)
            context.new_page().goto(url, wait_until="domcontentloaded", timeout=60000)
            update_job(job_id, status="Open", note="Click Apply on the job page. RoleHook fills in the form when it appears.")
            done = False
            while context.pages:
                for page in [] if done else list(context.pages):
                    if has_form(page):
                        page.wait_for_timeout(1500)
                        db = load()
                        filled, left = fill_form(page, db["profile"], db["answers"])
                        update_job(job_id, status="Ready for review", note="", filled=filled, left=left)
                        done = True
                        break
                if context.pages:
                    context.pages[0].wait_for_timeout(1000)
    except Exception as error:
        job = next((j for j in load()["jobs"] if j["id"] == job_id), None)
        if job and job["status"] == "Opening":
            print("Could not open job:", error)
            update_job(job_id, status="Problem", note="Couldn't open this job. It may have closed.")
    job = next((j for j in load()["jobs"] if j["id"] == job_id), None)
    if job and job["status"] == "Open":
        update_job(job_id, status="Closed", note="The window was closed before a form appeared.")


# ---------- web page ----------

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024


@app.before_request
def only_this_computer():
    """Stop other websites open in your browser from using this app."""
    hosts = {f"127.0.0.1:{PORT}", f"localhost:{PORT}"}
    if request.host not in hosts:
        abort(403)
    origin = request.headers.get("Origin")
    if request.method == "POST" and origin and urlparse(origin).netloc not in hosts:
        abort(403)


PAGE = r"""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>RoleHook</title>
<style>
:root{--ink:#14213d;--soft:#53607a;--paper:#fff;--mist:#e8edf3;--line:#c8d2de;--float:#d43d2a;--good:#17694c;--mid:#855300;--low:#6b7280}
*{box-sizing:border-box}[hidden]{display:none!important}
body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.5 "Avenir Next",Avenir,"Nunito Sans","Segoe UI",sans-serif}
h1,h2,h3,p{margin:0}
a{color:inherit;text-underline-offset:3px}
:focus-visible{outline:3px solid #3a78d6;outline-offset:2px}
input{width:100%;font:inherit;color:inherit;padding:9px 11px;border:1px solid #8592a6;border-radius:4px;background:#fff}
label{font-size:14px;color:var(--soft)}
label input{margin-top:3px;font-size:16px;color:var(--ink)}
button,.button{font:inherit;font-weight:600;padding:9px 18px;border:1px solid var(--ink);border-radius:4px;background:var(--ink);color:#fff;cursor:pointer;text-decoration:none;display:inline-block}
button.quiet,.button.quiet{background:none;color:var(--ink)}
button:disabled{opacity:.45;cursor:not-allowed}
.soft{color:var(--soft);font-size:14px}

.top{background:var(--ink);color:#fff;display:flex;align-items:center;gap:36px;padding:0 28px;min-height:60px;flex-wrap:wrap}
.name{font-size:22px;font-weight:700;letter-spacing:-.02em;text-decoration:none;display:flex;align-items:center;gap:10px}
.top nav{display:flex;gap:4px;align-self:stretch}
.top nav a{text-decoration:none;padding:18px 14px 14px;border-bottom:4px solid transparent;color:#cdd6e6}
.top nav a[aria-current]{color:#fff;border-color:var(--float);font-weight:600}
.float{display:inline-block;width:14px;height:14px;border-radius:50%;border:2px solid var(--ink);background:linear-gradient(var(--float) 50%,#fff 50%);flex:none}
.top .float{width:20px;height:20px;border-color:#fff}

.search{background:var(--mist);padding:20px 28px;display:flex;gap:14px;align-items:end;flex-wrap:wrap}
.search label{flex:1 1 220px;max-width:360px}
.note{padding:12px 28px;background:#fdf3d8;border-bottom:1px solid #e8d49a}
.note progress{width:160px;margin-left:10px;accent-color:var(--float);vertical-align:middle}

.bar{display:flex;gap:20px;align-items:center;padding:16px 28px;flex-wrap:wrap}
.bar h1{font-size:20px;font-weight:600;margin-right:auto}
.sort button{padding:5px 12px;font-weight:500;border-color:var(--line);background:none;color:var(--ink);font-size:14px}
.sort button[aria-pressed=true]{background:var(--mist);border-color:var(--ink)}

.desk{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(320px,1fr);border-top:1px solid var(--line);align-items:start;padding-bottom:90px}
.jobs{list-style:none;margin:0;padding:0;border-right:1px solid var(--line);min-height:60vh}
.row{display:grid;grid-template-columns:22px minmax(0,1fr) 150px 84px;gap:16px;align-items:center;padding:13px 20px 13px 28px;border-bottom:1px solid var(--line);cursor:pointer}
.row:hover{background:#f6f8fb}
.jobs li.on .row{background:var(--mist);box-shadow:inset 4px 0 var(--float)}
.row input{width:19px;height:19px;margin:0;accent-color:var(--float)}
.row .title{all:unset;cursor:pointer;font-weight:600;line-height:1.35;display:block}
.row .title:focus-visible{outline:3px solid #3a78d6;outline-offset:2px}
.row .when{text-align:right}
.match{display:grid;grid-template-columns:34px 1fr;gap:10px;align-items:center;font-weight:700;font-size:20px;font-variant-numeric:tabular-nums}
.match.none{display:block;font-size:14px;font-weight:400;color:var(--soft)}
.track{display:block;position:relative;height:2px;background:var(--line);margin:0 7px}
.track i{position:absolute;left:0;top:0;height:2px;background:currentColor}
.track .float{position:absolute;top:-6px;margin-left:-7px}
.strong{color:var(--good)}.possible{color:var(--mid)}.weak{color:var(--low)}

.panel{position:sticky;top:0;padding:24px 28px;max-height:100vh;overflow:auto}
.panel h2{font-size:24px;line-height:1.2;letter-spacing:-.015em}
.panel h3{font-size:16px;margin:22px 0 6px}
.verdict{display:grid;grid-template-columns:auto 1fr;gap:18px;align-items:center;margin:20px 0 4px}
.verdict b{font-size:52px;line-height:1;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.flags{margin:16px 0 0;padding:10px 14px;background:#fbe9e6;border-left:4px solid var(--float)}
.tags{display:flex;flex-wrap:wrap;gap:6px;list-style:none;margin:0;padding:0}
.tags li{font-size:14px;padding:3px 9px;border-radius:3px;background:#dcefe6;color:#0f4c37}
.tags.miss li{background:none;box-shadow:inset 0 0 0 1px #8592a6;color:var(--ink)}
.parts{width:100%;border-collapse:collapse;font-size:14px}
.parts td,.parts th{padding:7px 0;border-top:1px solid var(--line);text-align:left;vertical-align:top;font-weight:400}
.parts th{font-weight:600;width:100px}.parts td:last-child{text-align:right;font-variant-numeric:tabular-nums;padding-left:10px}

.tray{position:fixed;inset:auto 0 0;background:var(--ink);color:#fff;padding:14px 28px;display:flex;gap:18px;align-items:center;flex-wrap:wrap}
.tray button{background:var(--float);border-color:var(--float)}
.tray .soft{color:#cdd6e6;margin-right:auto}

.page{max-width:920px;padding:28px;padding-bottom:70px}
.page>h1{font-size:26px;letter-spacing:-.02em;margin-bottom:6px}
.page h2{font-size:18px;margin:30px 0 6px}
.fields{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px;margin:22px 0}
.lines{list-style:none;margin:0;padding:0}
.lines>li{padding:12px 0;border-top:1px solid var(--line);display:flex;gap:6px 20px;flex-wrap:wrap;justify-content:space-between}
.app{padding:18px 0;border-top:1px solid var(--line)}
.app header{display:flex;gap:16px;justify-content:space-between;align-items:baseline}
.app .q{margin:14px 0}.app .q form{display:flex;gap:8px;margin-top:4px;max-width:620px}
.empty{padding:48px 28px;max-width:560px}.empty h2{font-size:22px;margin-bottom:8px}
summary{cursor:pointer}
@media(max-width:860px){
 .desk{grid-template-columns:1fr}.jobs{border:0}.desk>aside{display:none}
 .row{grid-template-columns:22px minmax(0,1fr) 92px;padding:13px 16px;gap:12px}.row .when{grid-column:2/4;text-align:left;margin-top:-8px}
 .jobs .panel{position:static;max-height:none;padding:18px 16px;border-bottom:1px solid var(--line)}
 .top,.search,.bar,.note,.tray,.page{padding-left:16px;padding-right:16px}.top{gap:0 20px;padding-top:10px}.tray .soft{display:none}.tray{justify-content:space-between}.top nav a{padding:10px 8px 8px}
 .match{grid-template-columns:30px 1fr}
}
</style>
<header class="top"><a class="name" href="/"><span class="float"></span>RoleHook</a>
<nav aria-label="Main">{% for key, label in [('jobs','Jobs'),('applications','Applications'),('portals','Portals'),('profile','Profile')] %}
<a href="/{{ '' if key == 'jobs' else key }}" {% if view == key %}aria-current="page"{% endif %}>{{ label }}</a>{% endfor %}</nav><span style="margin-left:auto;font-size:14px;color:#cdd6e6">Built by Charan</span></header>
{% macro line(score, level) %}<span class="track {{ level }}"><i style="width:{{ score }}%"></i><span class="float" style="left:{{ score }}%"></span></span>{% endmacro %}
{% if msg %}<p class="note" role="status">{{ msg }}</p>{% endif %}
{% if work.doing %}<p class="note" role="status">{{ work.doing }}. <span id="done">{{ work.done }}</span> of {{ work.total }} {{ work.unit }} done.
<progress id="bar" max="{{ work.total }}" value="{{ work.done }}"></progress></p>{% endif %}

{% if view == 'jobs' %}
<form class="search" method="post" action="/find">
 <label>Job title<input name="keyword" value="{{ found.keyword }}" placeholder="java developer, devops"></label>
 <label>City or state<input name="place" value="{{ found.place }}" placeholder="Chicago or IL"></label>
 <button {{ 'disabled' if work.doing }}>Search {{ searched|length }} portal{{ '' if searched|length == 1 else 's' }}</button>
</form>
{% if resume_problem %}<p class="note">{{ resume_problem }} <a href="/profile">Open your profile</a></p>{% endif %}
{% if found.jobs %}
<div class="bar"><h1>{{ found.jobs|length }} job{{ '' if found.jobs|length == 1 else 's' }} from the last {{ days }} days</h1>
 <div class="sort" role="group" aria-label="Sort jobs"><button type="button" data-sort="new" aria-pressed="true">Newest</button> <button type="button" data-sort="match" aria-pressed="false">Best match</button></div>
 <a class="soft" href="/portals">Results by portal</a></div>
<form method="post" action="/apply"><div class="desk"><ul class="jobs">
{% for job in found.jobs %}{% set m = job.match %}
<li data-url="{{ job.url }}" data-order="{{ loop.index0 }}" data-score="{{ m.score if m.score is not none else -1 }}"><div class="row">
 <input type="checkbox" name="job" value="{{ job.url }}" aria-label="Select {{ job.title }}" {{ 'disabled' if job.url in done }}>
 <div><button type="button" class="title">{{ job.title }}</button><span class="soft">{{ job.portal }}{% if job.place %}, {{ job.place }}{% endif %}{% if job.url in done %}. Submitted{% endif %}</span></div>
 {% if m.score is not none %}<div class="match {{ m.level }}" aria-label="Match {{ m.score }} out of 100">{{ m.score }}{{ line(m.score, m.level) }}</div>{% else %}<div class="match none">{{ 'Reading' if work.doing and not job.unread else 'No score' }}</div>{% endif %}
 <span class="soft when">{{ job.when or 'No date' }}</span></div>
 <div class="panel" hidden><h2>{{ job.title }}</h2><p class="soft">{{ job.portal }}{% if job.place %}, {{ job.place }}{% endif %}. {{ 'Posted ' + job.when|lower if job.when else 'No posting date, so it could be older than ' ~ days ~ ' days' }}.</p>
 {% if m.score is not none %}<div class="verdict {{ m.level }}"><b>{{ m.score }}</b><div>{{ line(m.score, m.level) }}<p style="margin-top:14px;font-weight:600">{{ m.label }}</p></div></div>
 {% else %}<p style="margin-top:18px">{{ m.why }}</p>{% endif %}
 {% if m.flags %}<div class="flags"><b>Check before you apply</b><br>{{ m.flags|join('. ') }}.</div>{% endif %}
 {% if m.have %}<h3>In your resume</h3><ul class="tags">{% for s in m.have %}<li>{{ s }}</li>{% endfor %}</ul>{% endif %}
 {% if m.missing %}<h3>Asked for, not in your resume</h3><ul class="tags miss">{% for s in m.missing %}<li>{{ s }}</li>{% endfor %}</ul><p class="soft" style="margin-top:6px">Add one to your resume only if you've really used it.</p>{% endif %}
 {% if m.nice %}<h3>Nice to have, not in your resume</h3><ul class="tags miss">{% for s in m.nice %}<li>{{ s }}</li>{% endfor %}</ul>{% endif %}
 {% if m.parts %}<h3>How this was scored</h3><table class="parts">{% for p in m.parts %}<tr><th scope="row">{{ p.name }}</th><td>{{ p.note }}</td><td>{{ p.value }}%</td></tr>{% endfor %}</table>
 <p class="soft" style="margin-top:8px">This is RoleHook's estimate. Employers' systems score differently.</p>{% endif %}
 <p style="margin-top:20px"><a class="button quiet" href="{{ job.url }}" target="_blank" rel="noopener">Read the full post</a></p></div></li>{% endfor %}
</ul><aside id="side" aria-live="polite"></aside></div>
<div class="tray" hidden><b id="count"></b><span class="soft">RoleHook opens each one. Click Apply there, check the form it fills in, then submit it yourself.</span><button>Open selected jobs</button></div></form>
{% elif found.jobs is not none %}<div class="empty"><h2>No jobs matched</h2><p>Try a shorter job title, clear the city, or <a href="/portals">switch on more portals</a>.</p></div>
{% elif not work.doing %}<div class="empty"><h2>Find jobs worth applying to</h2><p>Type a job title. RoleHook searches your portals, reads each job description and shows how well your resume matches.</p></div>{% endif %}

{% elif view == 'applications' %}<main class="page"><h1>Applications</h1><p class="soft">Jobs you've opened with RoleHook, newest first.</p><div style="margin-top:20px">
{% for job in db.jobs|reverse %}<article class="app"><header><div><b>{{ job.title }}</b><br><span class="soft">{{ job.portal or '' }} {{ job.date }}</span></div><b>{{ job.status }}</b></header>
 {% if job.note and job.status != 'Submitted' %}<p style="margin-top:8px">{{ job.note }}</p>{% endif %}{% if job.filled %}<p class="soft" style="margin-top:8px">Filled in: {{ job.filled|join(', ') }}</p>{% endif %}
 {% if job.left %}<details style="margin-top:10px" {{ 'open' if job.status == 'Ready for review' }}><summary>{{ job.left|length }} left for you</summary>
 {% for q in job.left %}<div class="q">{{ q.question }}{% if q.options %}<div class="soft">Choices: {{ q.options|join(', ') }}</div>{% endif %}
 {% if q.save %}<form method="post" action="/answer"><input type="hidden" name="question" value="{{ q.question }}"><input name="answer" aria-label="Answer" value="{{ saved(q.question) }}" placeholder="Save an answer for next time"><button class="quiet">Save</button></form>
 {% else %}<div class="soft">Answer this one on the form.</div>{% endif %}</div>{% endfor %}</details>{% endif %}
 {% if job.status in ('Open', 'Closed', 'Ready for review') %}<form method="post" action="/submitted/{{ job.id }}" style="margin-top:14px"><button class="quiet">I submitted it</button></form>{% endif %}</article>
{% else %}<p>Nothing yet. <a href="/">Find a job</a> and open it to start.</p>{% endfor %}</div></main>

{% elif view == 'portals' %}<main class="page"><h1>Portals</h1><p class="soft">{{ searched|length }} searched for you, {{ manual|length }} to open yourself.</p>
<form method="post" action="/check" style="margin-top:16px"><button {{ 'disabled' if work.doing }}>{{ 'Test portals again' if checked else 'Test my portals' }}</button>
 <p class="soft" style="margin-top:8px">This only finds out which portals RoleHook can read. It doesn't look for jobs. To find jobs, go to the <a href="/">Jobs page</a> and type a job title.{% if checked %} Last tested {{ checked }}, so you don't need to do it again now.{% else %} You need to do it once.{% endif %}</p></form>
<h2>Searched for you</h2><ul class="lines">{% for p in searched %}{% set r = report.get(p.name) %}<li><b>{{ p.name }}</b><span class="soft">{% if r %}{{ r.count }} matched out of {{ r.read }} read. {{ r.message }}{% elif p.dated is defined and not p.dated %}Dates not shown in its list{% endif %}</span></li>{% endfor %}</ul>
<h2>Open these yourself</h2><ul class="lines">{% for name, url, note in manual %}<li><a href="{{ url }}" target="_blank" rel="noopener">{{ name }}</a><span class="soft">{{ note }}</span></li>{% endfor %}</ul></main>

{% else %}<main class="page"><h1>Profile</h1><p class="soft">Used to fill in forms and score jobs. It's stored in the data folder on this computer.</p>
<form method="post" action="/profile" enctype="multipart/form-data"><div class="fields">
 {% for key, name in fields %}<label>{{ name }}<input name="{{ key }}" value="{{ db.profile.get(key,'') }}"></label>{% endfor %}
 <label>Resume (PDF or .docx)<input type="file" name="resume" accept=".pdf,.docx">{% if db.profile.resume_name %}<span>Saved: {{ db.profile.resume_name }}</span>{% endif %}</label></div>
 <button>Save profile</button></form>
{% if resume_skills %}<h2>Skills RoleHook found in your resume</h2><ul class="tags">{% for s in resume_skills %}<li>{{ s }}</li>{% endfor %}</ul><p class="soft" style="margin-top:8px">Shows about {{ '%g'|format(resume_years) }} years of work. If something's missing, name it plainly in your resume.</p>
{% elif resume_problem %}<p style="margin-top:22px">{{ resume_problem }}</p>{% endif %}</main>{% endif %}
<script>
const list = document.querySelector('.jobs');
if (list) {
  const side = document.getElementById('side'), tray = document.querySelector('.tray'), wide = matchMedia('(min-width:861px)');
  const store = {get: k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch {} }};
  const items = [...list.children], boxes = items.map(li => li.querySelector('input')), panels = new Map(items.map(li => [li, li.querySelector('.panel')]));
  let open = null;
  const show = (li, toggle) => {
    if (open) { open.classList.remove('on'); panels.get(open).hidden = true; open.append(panels.get(open)); }
    if (toggle && open === li && !wide.matches) { open = null; return; }
    open = li; li.classList.add('on'); store.set('open', li.dataset.url);
    const panel = panels.get(li); panel.hidden = false; (wide.matches ? side : li).append(panel); panel.scrollTop = 0;
  };
  const count = () => {
    const n = boxes.filter(b => b.checked).length;
    boxes.forEach(b => { if (!b.checked && !b.closest('li').querySelector('.soft').textContent.endsWith('Submitted')) b.disabled = n >= {{ max_open }}; });
    tray.hidden = !n; document.getElementById('count').textContent = n + (n === 1 ? ' job selected' : ' jobs selected') + (n >= {{ max_open }} ? ', the most at one time' : '');
    store.set('picked', boxes.filter(b => b.checked).map(b => b.value));
  };
  const sort = by => {
    items.sort((a, b) => (by === 'match' ? b.dataset.score - a.dataset.score : 0) || a.dataset.order - b.dataset.order).forEach(li => list.append(li));
    document.querySelectorAll('[data-sort]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sort === by)); store.set('sort', by);
  };
  items.forEach(li => li.querySelector('.row').addEventListener('click', e => { if (e.target.type !== 'checkbox') show(li, true); }));
  boxes.forEach(b => { b.checked = !b.disabled && (store.get('picked') || []).includes(b.value); b.addEventListener('change', count); });
  document.querySelectorAll('[data-sort]').forEach(b => b.addEventListener('click', () => sort(b.dataset.sort)));
  document.querySelector('[action="/apply"]').addEventListener('submit', () => store.set('picked', []));
  sort(store.get('sort') || 'new'); count();
  const last = items.find(li => li.dataset.url === store.get('open'));
  if (last || wide.matches) show(last || list.firstElementChild);
}
{% if work.doing or (busy and view == 'applications') %}
const timer = setInterval(async () => {
  const [now, done] = (await (await fetch('/state')).text()).split('|');
  if (now !== {{ state.split('|')[0]|tojson }}) { clearInterval(timer); location.reload(); }
  const shown = document.getElementById('done');
  if (shown) { shown.textContent = done; document.getElementById('bar').value = done; }
}, 2000);{% endif %}
</script></html>"""


FOUND = {"keyword": "", "place": "", "jobs": None, "report": []}  # the last search


def state():
    """Changes whenever a job's status does, so the page knows when to refresh."""
    return ",".join([WORK["doing"]] + [j["id"][:6] + j["status"][:2] for j in load()["jobs"][-20:]]) + f"|{WORK['done']}"


def show(msg="", view="jobs"):
    db = load()
    searched, manual = portal_list()
    text, problem = resume_text()
    for job in FOUND["jobs"] or []:
        score = job["match"]["score"]
        if score is not None:
            job["match"]["level"], job["match"]["label"] = (
                ("strong", "Strong match") if score >= 75 else ("possible", "Possible match") if score >= 50 else ("weak", "Weak match"))
    return render_template_string(
        PAGE, db=db, fields=PROFILE_FIELDS, msg=msg, view=view,
        busy=any(j["status"] in ("Opening", "Open") for j in db["jobs"]), state=state(),
        found=FOUND, days=DAYS, max_open=MAX_OPEN, searched=searched, manual=manual, work=dict(WORK),
        report={r["name"]: r for r in FOUND["report"]}, resume_problem=problem,
        resume_skills=sorted(find_skills(text), key=str.lower) if view == "profile" else [],
        resume_years=years_worked(text, date.today()) if view == "profile" else 0,
        checked=db.get("checked"), unchecked=sum(not note for _, _, note in OPEN_YOURSELF),
        done={j["url"] for j in db["jobs"] if j["status"] == "Submitted"},
        saved=lambda q: db["answers"].get(norm(q), {}).get("answer", ""))


@app.get("/")
def home():
    return show()


@app.get("/<any(applications, portals, profile):view>")
def other_page(view):
    return show(view=view)


@app.post("/profile")
def save_profile():
    values = {key: request.form.get(key, "").strip() for key, _ in PROFILE_FIELDS}
    upload = request.files.get("resume")
    if upload and upload.filename:
        name = re.sub(r"[^\w. -]", "_", Path(upload.filename.replace("\\", "/")).name)
        if Path(name).suffix.lower() not in {".pdf", ".docx"}:
            return show("Your resume needs to be a PDF or a .docx Word file.", "profile")
        folder = DATA / "resume"
        folder.mkdir(parents=True, exist_ok=True)
        upload.save(folder / name)
        values.update(resume=str(folder / name), resume_name=name)
    change(lambda db: db["profile"].update(values))
    if FOUND["jobs"] and not WORK["doing"]:
        score_all(FOUND["jobs"])  # a new resume changes the scores
    return redirect("/profile")


@app.get("/state")
def get_state():
    return state()


@app.post("/find")
def find():
    keyword, place = request.form.get("keyword", "").strip(), request.form.get("place", "").strip()
    portals, today = portal_list()[0], date.today()

    def finish(results):
        jobs, report = combine(portals, results, keyword, place)
        score_all(jobs)
        FOUND.update(keyword=keyword, place=place, jobs=jobs, report=report)  # show the list while scores are worked out
        to_read = {}
        for job in jobs[:MAX_SCORES]:
            to_read.setdefault(job["portal"], []).append(job)
        for job in jobs[MAX_SCORES:]:
            job["unread"] = f"RoleHook reads the first {MAX_SCORES} job descriptions. Search for a narrower title to score this one."
        if to_read:
            WORK.update(doing="Reading job descriptions", done=0, total=min(len(jobs), MAX_SCORES), unit="jobs")
            with ThreadPoolExecutor(AT_ONCE) as pool:
                list(pool.map(lambda some: read_jobs(some, today), to_read.values()))
        jobs = newest_first(jobs)
        score_all(jobs)
        FOUND.update(jobs=jobs)
    in_background("Searching your portals", portals, lambda portal: search_portal(portal, today, keyword), finish)
    return redirect("/")


@app.post("/check")
def check():
    items, today = [(name, url) for name, url, note in OPEN_YOURSELF if not note], date.today()

    def finish(results):
        def save(db):
            db["portals"] = {name: result for (name, _), result in zip(items, results)}
            db["checked"] = datetime.now().strftime("%b %d, %Y")
        change(save)
    in_background("Testing which portals can be read. This is not a job search", items, lambda item: check_portal(*item, today), finish)
    return redirect("/portals")


@app.post("/apply")
def apply():
    known = {j["url"] for j in FOUND["jobs"] or []}
    urls = [u for u in request.form.getlist("job") if u in known]
    if not urls:
        return show("Tick at least one job first.")
    return start(urls)


def start(urls):
    db = load()
    if not db["profile"].get("email") or not db["profile"].get("resume"):
        return show("Add your email and resume first.", "profile")
    done = {j["url"] for j in db["jobs"] if j["status"] in ("Submitted", "Opening", "Open")}
    urls = [u for u in dict.fromkeys(urls) if u not in done]
    if not urls:
        return show("You already applied to that, or it's already open.")
    if len(urls) > MAX_OPEN:
        return show(f"Pick up to {MAX_OPEN} jobs at a time, so you can check each one properly.")
    known = {j["url"]: j for j in FOUND["jobs"]}
    new = [{"id": uuid.uuid4().hex, "url": u, "title": known[u]["title"], "portal": known[u]["portal"], "status": "Opening",
            "date": datetime.now().strftime("%b %d, %Y"), "filled": [], "left": []} for u in urls]

    def add(db):
        db["jobs"] = [j for j in db["jobs"] if j["url"] not in urls] + new
    change(add)
    for job in new:
        threading.Thread(target=run_job, args=(job["id"], job["url"]), daemon=True).start()
    return redirect("/applications")


@app.post("/answer")
def save_answer():
    question, answer = request.form.get("question", ""), request.form.get("answer", "").strip()

    def fn(db):
        if answer:
            db["answers"][norm(question)] = {"question": question, "answer": answer}
        else:
            db["answers"].pop(norm(question), None)
    if norm(question):
        change(fn)
    return redirect("/applications")


@app.post("/submitted/<job_id>")
def submitted(job_id):
    update_job(job_id, status="Submitted", note="")
    return redirect("/applications")


if __name__ == "__main__":
    # Anything left mid-fill from last time isn't running any more.
    for old in load()["jobs"]:
        if old["status"] in ("Opening", "Open", "Filling"):
            update_job(old["id"], status="Closed", note="RoleHook was stopped before this was filled in.")
    print(f"Open http://127.0.0.1:{PORT} in your browser. Press Ctrl+C here to stop.")
    app.run(host="127.0.0.1", port=PORT, threaded=True)

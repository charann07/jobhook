const FRESH = "https://raw.githubusercontent.com/charann07/jobhook/main/jobs.json"; // updated every day by GitHub Actions
const DAYS = 7, SHOWN = 100;
const STATES = {"alabama": "AL", "alaska": "AK", "arizona": "AZ", "arkansas": "AR", "california": "CA", "colorado": "CO", "connecticut": "CT", "delaware": "DE", "florida": "FL", "georgia": "GA", "hawaii": "HI", "idaho": "ID", "illinois": "IL", "indiana": "IN", "iowa": "IA", "kansas": "KS", "kentucky": "KY", "louisiana": "LA", "maine": "ME", "maryland": "MD", "massachusetts": "MA", "michigan": "MI", "minnesota": "MN", "mississippi": "MS", "missouri": "MO", "montana": "MT", "nebraska": "NE", "nevada": "NV", "new hampshire": "NH", "new jersey": "NJ", "new mexico": "NM", "new york": "NY", "north carolina": "NC", "north dakota": "ND", "ohio": "OH", "oklahoma": "OK", "oregon": "OR", "pennsylvania": "PA", "rhode island": "RI", "south carolina": "SC", "south dakota": "SD", "tennessee": "TN", "texas": "TX", "utah": "UT", "vermont": "VT", "virginia": "VA", "washington": "WA", "west virginia": "WV", "wisconsin": "WI", "wyoming": "WY", "district of columbia": "DC"};
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const store = { get: k => { try { return JSON.parse(localStorage.getItem("rolehook." + k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem("rolehook." + k, JSON.stringify(v)); return true; } catch { return false; } } };
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const safe = u => /^https?:\/\//.test(u) ? esc(u) : "#";
let data = { jobs: [], portals: [] }, me = store.get("me") || {}, apps = store.get("apps") || [], sort = "match", query = { keyword: "", place: "" }, open = null;
const picked = new Set(), ul = $(".jobs"), side = $("#side"), wide = matchMedia("(min-width:861px)");

const ago = posted => { const [y, m, d] = posted.split("-"), now = new Date(); return Math.max(0, Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(y, m - 1, d)) / 864e5)); };
const when = j => { if (!j.posted) return "No date"; const n = ago(j.posted); return n === 0 ? "Today" : n === 1 ? "1 day ago" : n + " days ago"; };
const level = n => n >= 75 ? ["strong", "Strong match"] : n >= 50 ? ["possible", "Possible match"] : ["weak", "Weak match"];
const line = n => `<span class="track ${level(n)[0]}"><i style="width:${n}%"></i><span class="float" style="left:${n}%"></span></span>`;
const tags = (name, list, miss) => list.length ? `<h3>${name}</h3><ul class="tags ${miss ? "miss" : ""}">${list.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
const hasResume = () => (me.resume || "").trim().split(/\s+/).length >= 50;

function score() {
  for (const j of data.jobs) j.match = j.facts && hasResume() ? scoreFacts(j.title, j.facts, me.resume) : { score: null, flags: j.facts ? j.facts.flags : [], have: [], missing: [], nice: [], parts: [] };
}

function matches(job) {
  const title = words(job.title), options = query.keyword.split(",").map(words).filter(o => o.length);
  if (options.length && !options.some(o => o.every(w => title.some(t => t.startsWith(w))))) return false;
  const place = words(STATES[query.place.trim().toLowerCase()] || query.place).join(" "), where = words(job.place);
  return !place || (place.length === 2 ? where.includes(place) : where.join(" ").includes(place) || title.join(" ").includes(place));
}

function panel(j) {
  const m = j.match, why = !j.facts ? "RoleHook couldn't read this job's description. Read the full post to check it."
    : !hasResume() ? 'Add your resume in <a href="#profile">your profile</a> to see a match score.' : "This post names too few skills to give a fair score. Read it yourself.";
  return `<div class="panel"><h2>${esc(j.title)}</h2><p class="soft">${esc(j.portal)}${j.place ? ", " + esc(j.place) : ""}. ${j.posted ? "Posted " + when(j).toLowerCase() : "No posting date, so it could be older than " + DAYS + " days"}.</p>
  ${m.score === null ? `<p style="margin-top:18px">${why}</p>` : `<div class="verdict ${level(m.score)[0]}"><b>${m.score}</b><div>${line(m.score)}<p style="margin-top:14px;font-weight:600">${level(m.score)[1]}</p></div></div>`}
  ${m.flags.length ? `<div class="flags"><b>Check before you apply</b><br>${esc(m.flags.join(". "))}.</div>` : ""}
  ${tags("In your resume", m.have)}${tags("Asked for, not in your resume", m.missing, 1)}${m.missing.length ? '<p class="soft" style="margin-top:6px">Add one to your resume only if you\'ve really used it.</p>' : ""}${tags("Nice to have, not in your resume", m.nice, 1)}
  ${m.parts.length ? `<h3>How this was scored</h3><table class="parts">${m.parts.map(p => `<tr><th scope="row">${p.name}</th><td>${esc(p.note)}</td><td>${p.value}%</td></tr>`).join("")}</table><p class="soft" style="margin-top:8px">This is RoleHook's estimate. Employers' systems score differently.</p>` : ""}
  <p style="margin-top:20px"><a class="button" href="${safe(j.url)}" target="_blank" rel="noopener">Open the job post</a></p></div>`;
}

function drawTray() {
  $(".tray").hidden = !picked.size;
  $("#count").textContent = picked.size + (picked.size === 1 ? " job selected" : " jobs selected");
}

function drawJobs() {
  const all = data.jobs.filter(matches).sort((a, b) => (sort === "match" ? (b.match.score ?? -1) - (a.match.score ?? -1) : 0) || (b.posted || "").localeCompare(a.posted || ""));
  const list = all.slice(0, SHOWN);
  $("#total").textContent = !data.collected ? "No jobs collected yet" : !all.length ? "No jobs match. Try a shorter title" : `${all.length} job${all.length === 1 ? "" : "s"} from the last ${DAYS} days` + (all.length > SHOWN ? `, showing ${SHOWN}` : "");
  $("#need-resume").hidden = hasResume();
  $$("[data-sort]").forEach(b => b.setAttribute("aria-pressed", b.dataset.sort === sort));
  if (!list.includes(open)) open = wide.matches ? list[0] || null : null;
  const applied = new Set(apps.map(a => a.url));
  ul.innerHTML = list.map(j => `<li data-i="${data.jobs.indexOf(j)}" class="${j === open ? "on" : ""}"><div class="row"><input type="checkbox" aria-label="Select ${esc(j.title)}" ${picked.has(j) ? "checked" : ""} ${applied.has(j.url) ? "disabled" : ""}>
   <div><button type="button" class="title" aria-expanded="${j === open}">${esc(j.title)}</button><span class="soft">${esc(j.portal)}${j.place ? ", " + esc(j.place) : ""}${applied.has(j.url) ? ". In your applications" : ""}</span></div>
   ${j.match.score === null ? '<div class="match none">No score</div>' : `<div class="match ${level(j.match.score)[0]}" aria-label="Match ${j.match.score} out of 100">${j.match.score}${line(j.match.score)}</div>`}<span class="soft when">${when(j)}</span></div>${j === open && !wide.matches ? panel(j) : ""}</li>`).join("");
  side.innerHTML = open && wide.matches ? panel(open) : "";
  drawTray();
}

function drawApps() {
  $("#apps").innerHTML = apps.length ? apps.map((a, i) => `<article class="app"><header><div><b>${esc(a.title)}</b><br><span class="soft">${esc(a.portal)}, added ${esc(a.date)}</span></div><b>${a.done ? "Submitted" : "To do"}</b></header>
   <div class="acts"><a class="button quiet" href="${safe(a.url)}" target="_blank" rel="noopener">Open the job post</a>${a.done ? "" : `<button type="button" class="quiet" data-done="${i}">I submitted it</button>`}<button type="button" class="quiet" data-remove="${i}">Remove</button></div></article>`).join("")
    : '<p>Nothing yet. <a href="#jobs">Find a job</a>, tick it, and add it here.</p>';
}

function drawPortals() {
  const row = p => `<li><a href="${safe(p.url)}" target="_blank" rel="noopener">${esc(p.name)}</a><span class="soft">${p.on ? p.count + " jobs. " : ""}${esc(p.message)}</span></li>`;
  const on = data.portals.filter(p => p.on), off = data.portals.filter(p => !p.on);
  $("#portal-total").textContent = data.portals.length ? `${on.length} searched for you, ${off.length} to open yourself.` : "The portals show up here after the first daily search.";
  $("#on").innerHTML = on.map(row).join(""); $("#off").innerHTML = off.map(row).join("");
}

function drawProfile() {
  for (const e of $("#me").elements) if (e.name) e.value = me[e.name] || "";
  const skills = [...findSkills(me.resume || "")].sort((a, b) => a.localeCompare(b));
  $("#found").hidden = !skills.length;
  $("#skills").innerHTML = skills.map(s => `<li>${esc(s)}</li>`).join("");
  $("#years").textContent = `Shows about ${yearsWorked(me.resume || "", new Date())} years of work. If something's missing, name it plainly in your resume.`;
}

function route() {
  const view = ["applications", "portals", "profile"].find(v => location.hash === "#" + v) || "jobs";
  for (const v of ["jobs", "applications", "portals", "profile"]) document.getElementById(v).hidden = v !== view;
  $$(".top nav a").forEach(a => a.getAttribute("href") === "#" + view ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  ({ jobs: drawJobs, applications: drawApps, portals: drawPortals, profile: drawProfile })[view]();
  scrollTo(0, 0);
}

ul.addEventListener("click", e => {
  const li = e.target.closest("li[data-i]"); if (!li || e.target.closest(".panel")) return;
  const j = data.jobs[li.dataset.i];
  if (e.target.type === "checkbox") { e.target.checked ? picked.add(j) : picked.delete(j); drawTray(); return; }
  open = open === j && !wide.matches ? null : j; drawJobs(); ul.querySelector(`[data-i="${li.dataset.i}"] .title`).focus({ preventScroll: true });
});
$$("[data-sort]").forEach(b => b.addEventListener("click", () => { sort = b.dataset.sort; drawJobs(); }));
$("#search").addEventListener("submit", e => { e.preventDefault(); query = Object.fromEntries(new FormData(e.target)); open = null; drawJobs(); });
$("#add").addEventListener("click", () => {
  const today = new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" });
  apps = [...[...picked].map(j => ({ title: j.title, portal: j.portal, url: j.url, date: today, done: false })), ...apps];
  store.set("apps", apps); picked.clear(); location.hash = "#applications";
});
$("#apps").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.done) apps[b.dataset.done].done = true; else apps.splice(b.dataset.remove, 1);
  store.set("apps", apps); drawApps();
});
$("#file").addEventListener("change", async e => {
  const file = e.target.files[0], state = $("#file-state"); if (!file) return;
  state.textContent = "Reading your resume";
  try {
    const text = (await readResume(file)).replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
    if (text.split(/\s+/).length < 50) { state.textContent = "This file has almost no readable text. It may be a scanned picture. Paste your resume below instead."; return; }
    $("#me").elements.resume.value = text; state.textContent = "Read your resume. Check the text below, then save your profile.";
  } catch (error) { console.error(error); state.textContent = "Couldn't read that file. Paste your resume below instead."; }
});
$("#me").addEventListener("submit", e => {
  e.preventDefault(); me = Object.fromEntries([...e.target.elements].filter(x => x.name).map(x => [x.name, x.value.trim()]));
  const kept = store.set("me", me); sort = hasResume() ? "match" : "new"; score(); drawProfile();
  $("#saved").innerHTML = (kept ? "Saved in this browser." : "This browser won't keep your details after you close the page.") + (hasResume() ? ' <a href="#jobs">See your matches</a>' : " Add your resume to see match scores.");
});
$("#clear").addEventListener("click", () => {
  if (!confirm("Delete your profile, resume and applications from this browser?")) return;
  try { localStorage.removeItem("rolehook.me"); localStorage.removeItem("rolehook.apps"); } catch {}
  me = {}; apps = []; $("#file").value = ""; $("#file-state").textContent = ""; score(); drawProfile(); $("#saved").textContent = "Deleted.";
});
addEventListener("hashchange", route); wide.addEventListener("change", () => { if (!$("#jobs").hidden) drawJobs(); });

(async () => {
  for (const url of [FRESH, "jobs.json"]) {
    try { const r = await fetch(url, { cache: "no-cache" }); if (r.ok) { data = await r.json(); break; } } catch {}
  }
  data.jobs = data.jobs.filter(j => !j.posted || ago(j.posted) <= DAYS);
  if (data.collected) $("#collected").textContent = "Updated " + new Date(data.collected).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  sort = hasResume() ? "match" : "new"; score(); route();
})();

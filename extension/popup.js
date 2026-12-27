const $ = id => document.getElementById(id);
const make = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
const FIELDS = ["first", "last", "email", "phone", "city", "country", "linkedin", "website", "resumeText"];
let me = {}, file = null;

// Runs one of the functions in page.js inside the tab you're looking at.
async function inPage(func, args = []) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const [answer] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func, args });
  return answer.result;
}

function show(which) {
  $("job").hidden = which !== "job"; $("me").hidden = which !== "me";
  $("tab-job").setAttribute("aria-pressed", which === "job"); $("tab-me").setAttribute("aria-pressed", which === "me");
}

async function score() {
  $("result").hidden = true; $("status").hidden = false;
  if ((me.resumeText || "").trim().split(/\s+/).length < 50) { $("status").textContent = "Paste your resume text in My details to see a match score."; return; }
  let job;
  try { job = await inPage(readJob); } catch { $("status").textContent = "RoleHook can't read this page. Open a job post and try again."; return; }
  const r = scoreJob(job.title, job.text, me.resumeText);
  if (r.score === null) { $("status").textContent = "This page names too few skills to score. Open the full job description and try again."; return; }
  const [level, label] = r.score >= 75 ? ["strong", "Strong match"] : r.score >= 50 ? ["possible", "Possible match"] : ["weak", "Weak match"];
  $("status").hidden = true; $("result").hidden = false;
  $("title").textContent = job.title; $("score").textContent = r.score; $("label").textContent = label; $("verdict").className = level;
  $("fill-line").style.width = $("marker").style.left = r.score + "%";
  $("flags").hidden = !r.flags.length; $("flags").textContent = "Check before you apply: " + r.flags.join(". ") + ".";
  $("skills").replaceChildren(...[["In your resume", r.have], ["Asked for, not in your resume", r.missing, "miss"], ["Nice to have, not in your resume", r.nice, "miss"]]
    .filter(([, list]) => list.length).flatMap(([name, list, style]) => {
      const ul = document.createElement("ul"); ul.className = style || ""; ul.append(...list.map(s => make("li", s)));
      return [make("h2", name), ul];
    }));
  $("parts").replaceChildren(...r.parts.map(p => { const tr = document.createElement("tr"); tr.append(make("td", p.name), make("td", p.note), make("td", p.value + "%")); return tr; }));
}

$("fill").addEventListener("click", async () => {
  if (!me.email) { show("me"); $("saved").textContent = "Add your details first."; return; }
  let r;
  try {
    const { resumeText, ...details } = me; // the page doesn't need your resume text
    r = await inPage(fillForm, [details, file]);
  } catch { $("filled").textContent = "RoleHook can't fill in this page."; return; }
  $("filled").replaceChildren(make("p", r.filled.length ? "Filled in: " + r.filled.join(", ") + "." : "Found nothing to fill in. Open the application form first. Some forms sit in a frame that RoleHook can't reach."));
  if (r.left.length) $("filled").append(make("p", "Left for you: " + r.left.join(", ") + "."));
  if (r.filled.length) $("filled").append(make("p", "Check everything, then submit it yourself."));
});

$("file").addEventListener("change", () => {
  const f = $("file").files[0]; if (!f) return;
  if (f.size > 4e6) { $("filename").textContent = "That file is over 4 MB. Choose a smaller one."; return; }
  const reader = new FileReader();
  reader.onload = () => { file = { name: f.name, type: f.type, data: reader.result.split(",")[1] }; $("filename").textContent = f.name + " is ready. Click Save details."; };
  reader.readAsDataURL(f);
});

$("me").addEventListener("submit", async e => {
  e.preventDefault();
  me = Object.fromEntries(FIELDS.map(n => [n, $("me").elements[n].value.trim()]));
  await chrome.storage.local.set({ me, file });
  $("saved").textContent = "Saved."; score();
});

$("clear").addEventListener("click", async () => {
  if (!confirm("Delete your saved details and resume from RoleHook?")) return;
  await chrome.storage.local.clear(); me = {}; file = null; $("me").reset(); $("filename").textContent = ""; $("saved").textContent = "Deleted."; score();
});

$("tab-job").addEventListener("click", () => show("job"));
$("tab-me").addEventListener("click", () => show("me"));

(async () => {
  ({ me = {}, file = null } = await chrome.storage.local.get(["me", "file"]));
  for (const n of FIELDS) $("me").elements[n].value = me[n] || "";
  if (file) $("filename").textContent = "Saved: " + file.name;
  if (!me.email) show("me");
  score();
})();

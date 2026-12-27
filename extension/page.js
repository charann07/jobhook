// These two functions run inside the job page, and only after you click the RoleHook icon.

// Reads the job title and description.
function readJob() {
  const got = (() => {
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
})();
  const heading = document.querySelector("main h1, article h1, h1");
  return { ...got, title: (heading ? heading.innerText : document.title).trim().split("\n")[0] };
}

// Fills in what it knows and leaves everything else blank. It never clicks Submit.
function fillForm(me, resume) {
  const norm = t => (t || "").toLowerCase().replace(/\((optional|required)\)/g, " ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const text = e => (e ? e.innerText || e.textContent || "" : "").trim();
  const shown = e => e.type === "file" || e.getClientRects().length > 0;
  const own = e => {
    const by = (e.getAttribute("aria-labelledby") || "").split(/\s+/).filter(Boolean).map(i => text(document.getElementById(i))).join(" ").trim();
    return (e.labels && e.labels.length ? text(e.labels[0]) : "") || by || e.getAttribute("aria-label") || "";
  };
  const group = e => {
    const lever = e.closest(".application-question"), set = e.closest("fieldset"), box = e.closest('[role="group"][aria-labelledby]');
    return (lever && text(lever.querySelector(".application-label"))) || (set && text(set.querySelector("legend"))) ||
      (box && text(document.getElementById(box.getAttribute("aria-labelledby")))) || "";
  };
  // A blank is better than a wrong answer, so the whole label has to match.
  const RULES = [
    [/^(legal )?first name$/, me.first], [/^(legal )?last name$|^surname$|^family name$/, me.last],
    [/^(your )?(full )?(legal )?name$/, [me.first, me.last].filter(Boolean).join(" ")],
    [/^(your |confirm )?e ?mail( address)?$/, me.email], [/^(mobile |cell )?(phone|telephone)( number)?$/, me.phone],
    [/^(current )?(location|city)( city)?$/, me.city], [/^country$|^(what is your )?(current )?country of residence$/, me.country],
    [/^(your )?linkedin( profile)?( url| link)?$/, me.linkedin], [/^(your )?(personal )?(website|portfolio)( url| link)?$/, me.website]
  ];
  const PERSONAL = /\b(gender|sex|race|ethnic\w*|hispanic|veteran|disab\w*|sexual|transgender|pronouns|age|birth|social security|ssn)\b/;
  const HINT = /eeo|disab|veteran|survey|pronoun/;
  const put = (e, value) => {
    const kind = e.tagName === "TEXTAREA" ? HTMLTextAreaElement : e.tagName === "SELECT" ? HTMLSelectElement : HTMLInputElement;
    Object.getOwnPropertyDescriptor(kind.prototype, "value").set.call(e, value); // so sites built with React notice it
    for (const type of ["input", "change", "blur"]) e.dispatchEvent(new Event(type, { bubbles: true }));
  };
  const filled = [], left = [], groups = new Set();
  for (const e of document.querySelectorAll("input, textarea, select")) {
    const type = e.tagName === "INPUT" ? e.type : e.tagName.toLowerCase(), hint = (e.id + " " + e.name).toLowerCase();
    if (["hidden", "submit", "button", "search", "password", "reset", "image"].includes(type) || e.disabled || e.readOnly || !shown(e) ||
        e.getAttribute("aria-hidden") === "true" || /captcha/.test(hint) || (type !== "file" && !own(e) && e.tabIndex < 0)) continue;
    const choice = type === "radio" || type === "checkbox";
    const label = ((type === "file" || choice ? group(e) : "") || own(e) || group(e) || e.placeholder || (e.name || e.id).replace(/_/g, " ")).replace(/[*✱]/g, " ").replace(/\s+/g, " ").trim();
    if (!label) continue;
    if (choice) {
      if (!groups.has(e.name || label)) { groups.add(e.name || label); left.push(label); }
      continue;
    }
    if (type === "file") {
      if (resume && !e.files.length && (/resume/.test(hint) || /\b(resume|résumé|cv)\b/i.test(label))) {
        const bytes = Uint8Array.from(atob(resume.data), c => c.charCodeAt(0)), carry = new DataTransfer();
        carry.items.add(new File([bytes], resume.name, { type: resume.type }));
        e.files = carry.files;
        for (const t of ["input", "change"]) e.dispatchEvent(new Event(t, { bubbles: true }));
        filled.push("Resume");
      } else if (!e.files.length) left.push(label);
      continue;
    }
    if (e.value && type !== "select") continue; // already answered
    const personal = PERSONAL.test(norm(label)) || HINT.test(hint);
    const rule = !personal && RULES.find(([p]) => p.test(norm(label)));
    let value = rule && rule[1];
    if (type === "select") {
      if (e.value && e.selectedIndex > 0) continue;
      const option = value && [...e.options].find(o => norm(o.text) === norm(value));
      value = option ? option.value : "";
    }
    if (value && e.getAttribute("role") !== "combobox") { put(e, value); filled.push(label); } else left.push(label);
  }
  return { filled: [...new Set(filled)], left: [...new Set(left)] };
}

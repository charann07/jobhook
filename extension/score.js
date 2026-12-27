// Works out the match score. Everything here runs in your browser and nothing is sent anywhere.

// [skill, names in any capitals, names where capitals matter]
const SKILLS = [
["Java", "Java", ""],
["JavaScript", "JavaScript|ecmascript", ""],
["TypeScript", "TypeScript", ""],
["Python", "Python", ""],
["C#", "C#|c[\\s-]+sharp", ""],
["C++", "C\\+\\+", ""],
["C language", "C[\\s-]+programming", "C[\\s-]+language"],
["Golang", "Golang|go[\\s-]+lang", ""],
["Ruby", "Ruby", ""],
["Ruby on Rails", "Ruby[\\s-]+on[\\s-]+Rails|rails", ""],
["PHP", "PHP", ""],
["Scala", "Scala", ""],
["Kotlin", "Kotlin", ""],
["Swift", "", "Swift"],
["Objective-C", "Objective-C", ""],
["Perl", "Perl", ""],
["Rust", "", "Rust"],
["Bash", "Bash|shell[\\s-]+script|shell[\\s-]+scripting", ""],
["PowerShell", "PowerShell", ""],
["SQL", "SQL", ""],
["PL/SQL", "PL/SQL|plsql", ""],
["T-SQL", "T-SQL|tsql", ""],
["HTML", "HTML|html5", ""],
["CSS", "CSS|css3", ""],
["SAS", "", "SAS"],
["MATLAB", "MATLAB", ""],
["COBOL", "COBOL", ""],
["VBA", "VBA", ""],
["React", "React|react\\.js|reactjs", ""],
["React Native", "React[\\s-]+Native", ""],
["Angular", "Angular|angularjs|angular\\.js", ""],
["Vue", "Vue|vue\\.js|vuejs", ""],
["Next.js", "Next\\.js|nextjs", ""],
["Node.js", "Node\\.js|nodejs|node[\\s-]+js", ""],
["Express.js", "Express\\.js|expressjs", ""],
["jQuery", "jQuery", ""],
["Redux", "Redux", ""],
["Webpack", "Webpack", ""],
["Bootstrap", "Bootstrap", ""],
["Tailwind", "Tailwind", ""],
["Spring Boot", "Spring[\\s-]+Boot|springboot", ""],
["Spring", "spring[\\s-]+framework|spring[\\s-]+mvc", "Spring"],
["Hibernate", "Hibernate", ""],
["J2EE", "J2EE|java[\\s-]+ee|jakarta[\\s-]+ee", ""],
["JPA", "JPA", ""],
["JUnit", "JUnit", ""],
["Maven", "Maven", ""],
["Gradle", "Gradle", ""],
[".NET", "\\.NET|dotnet|\\.net[\\s-]+core|asp\\.net", ""],
["Entity Framework", "Entity[\\s-]+Framework", ""],
["Django", "Django", ""],
["Flask", "Flask", ""],
["FastAPI", "FastAPI", ""],
["Laravel", "Laravel", ""],
["GraphQL", "GraphQL", ""],
["REST", "restful|rest[\\s-]+api|rest[\\s-]+apis", "REST"],
["SOAP", "", "SOAP"],
["Microservices", "Microservices|micro[\\s-]+services|microservice", ""],
["Kafka", "Kafka", ""],
["RabbitMQ", "RabbitMQ", ""],
["ActiveMQ", "ActiveMQ", ""],
["gRPC", "gRPC", ""],
["OAuth", "OAuth|oauth2", ""],
["WebSphere", "WebSphere", ""],
["WebLogic", "WebLogic", ""],
["Tomcat", "Tomcat", ""],
["Nginx", "Nginx", ""],
["AWS", "AWS|amazon[\\s-]+web[\\s-]+services", ""],
["Azure", "Azure", ""],
["GCP", "GCP|google[\\s-]+cloud", ""],
["AWS Lambda", "AWS[\\s-]+Lambda", ""],
["EC2", "EC2", ""],
["S3", "S3", ""],
["Docker", "Docker|containerization", ""],
["Kubernetes", "Kubernetes|k8s|eks|aks|gke", ""],
["OpenShift", "OpenShift", ""],
["Terraform", "Terraform", ""],
["CloudFormation", "CloudFormation", ""],
["Ansible", "Ansible", ""],
["Puppet", "", "Puppet"],
["Chef", "", "Chef"],
["Jenkins", "Jenkins", ""],
["GitLab", "GitLab", ""],
["GitHub", "GitHub", ""],
["Git", "", "Git"],
["Bitbucket", "Bitbucket", ""],
["CI/CD", "CI/CD|ci[\\s-]+cd|continuous[\\s-]+integration", ""],
["DevOps", "DevOps", ""],
["SRE", "SRE|site[\\s-]+reliability", ""],
["ArgoCD", "ArgoCD|argo[\\s-]+cd", ""],
["Helm", "Helm", ""],
["Prometheus", "Prometheus", ""],
["Grafana", "Grafana", ""],
["Splunk", "Splunk", ""],
["Datadog", "Datadog", ""],
["New Relic", "New[\\s-]+Relic", ""],
["Dynatrace", "Dynatrace", ""],
["ELK", "ELK|elastic[\\s-]+stack|kibana", ""],
["Linux", "Linux|rhel|red[\\s-]+hat|ubuntu", ""],
["Unix", "Unix", ""],
["Windows Server", "Windows[\\s-]+Server", ""],
["VMware", "VMware|vsphere", ""],
["Hyper-V", "Hyper-V", ""],
["Citrix", "Citrix", ""],
["Oracle", "Oracle", ""],
["MySQL", "MySQL", ""],
["PostgreSQL", "PostgreSQL|postgres", ""],
["SQL Server", "SQL[\\s-]+Server|ms[\\s-]+sql|mssql", ""],
["MongoDB", "MongoDB", ""],
["DynamoDB", "DynamoDB", ""],
["Cassandra", "Cassandra", ""],
["Redis", "Redis", ""],
["Elasticsearch", "Elasticsearch", ""],
["DB2", "DB2", ""],
["Snowflake", "Snowflake", ""],
["Redshift", "Redshift", ""],
["BigQuery", "BigQuery", ""],
["Databricks", "Databricks", ""],
["Teradata", "Teradata", ""],
["NoSQL", "NoSQL", ""],
["Neo4j", "Neo4j", ""],
["Spark", "Spark|pyspark|apache[\\s-]+spark", ""],
["Hadoop", "Hadoop", ""],
["Hive", "Hive", ""],
["Airflow", "Airflow", ""],
["dbt", "", "dbt"],
["ETL", "ETL|elt", ""],
["Informatica", "Informatica", ""],
["Talend", "Talend", ""],
["SSIS", "SSIS", ""],
["SSRS", "SSRS", ""],
["SSAS", "SSAS", ""],
["Data warehousing", "Data[\\s-]+warehousing|data[\\s-]+warehouse", ""],
["Data modeling", "Data[\\s-]+modeling|data[\\s-]+modelling", ""],
["Data pipelines", "Data[\\s-]+pipelines|data[\\s-]+pipeline", ""],
["Data governance", "Data[\\s-]+governance", ""],
["Tableau", "Tableau", ""],
["Power BI", "Power[\\s-]+BI|powerbi", ""],
["Looker", "Looker", ""],
["Qlik", "Qlik|qlikview|qlik[\\s-]+sense", ""],
["Excel", "", "Excel(?!\\s+(?:in|at|as)\\b)"],
["Data analysis", "Data[\\s-]+analysis|data[\\s-]+analytics", ""],
["Statistics", "Statistics|statistical[\\s-]+analysis", ""],
["Machine learning", "Machine[\\s-]+learning", ""],
["Deep learning", "Deep[\\s-]+learning", ""],
["NLP", "NLP|natural[\\s-]+language[\\s-]+processing", ""],
["Computer vision", "Computer[\\s-]+vision", ""],
["TensorFlow", "TensorFlow", ""],
["PyTorch", "PyTorch", ""],
["scikit-learn", "scikit-learn|sklearn", ""],
["Pandas", "Pandas", ""],
["NumPy", "NumPy", ""],
["Generative AI", "Generative[\\s-]+AI|genai|gen[\\s-]+ai", ""],
["LLM", "LLM|llms|large[\\s-]+language[\\s-]+models", ""],
["RAG", "RAG|retrieval[\\s-]+augmented[\\s-]+generation", ""],
["LangChain", "LangChain", ""],
["MLOps", "MLOps", ""],
["Prompt engineering", "Prompt[\\s-]+engineering", ""],
["Selenium", "Selenium", ""],
["Cypress", "Cypress", ""],
["Playwright", "Playwright", ""],
["Appium", "Appium", ""],
["Postman", "Postman", ""],
["Cucumber", "Cucumber|bdd", ""],
["TestNG", "TestNG", ""],
["JMeter", "JMeter", ""],
["LoadRunner", "LoadRunner", ""],
["Test automation", "Test[\\s-]+automation|automation[\\s-]+testing|automated[\\s-]+testing", ""],
["Manual testing", "Manual[\\s-]+testing", ""],
["Regression testing", "Regression[\\s-]+testing", ""],
["UAT", "UAT|user[\\s-]+acceptance[\\s-]+testing", ""],
["Quality assurance", "Quality[\\s-]+assurance|qa[\\s-]+testing", ""],
["TDD", "TDD|test[\\s-]+driven[\\s-]+development", ""],
["iOS", "iOS", ""],
["Android", "Android", ""],
["Flutter", "Flutter", ""],
["Xamarin", "Xamarin", ""],
["Figma", "Figma", ""],
["Sketch", "Sketch", ""],
["UX design", "UX[\\s-]+design|user[\\s-]+experience", ""],
["UI design", "UI[\\s-]+design|user[\\s-]+interface[\\s-]+design", ""],
["Wireframing", "Wireframing|wireframes", ""],
["Photoshop", "Photoshop|adobe[\\s-]+creative[\\s-]+suite", ""],
["Accessibility", "Accessibility|wcag", ""],
["Agile", "Agile", ""],
["Scrum", "Scrum", ""],
["Kanban", "Kanban", ""],
["SAFe", "SAFe", ""],
["Waterfall", "Waterfall", ""],
["Jira", "Jira", ""],
["Confluence", "Confluence", ""],
["Azure DevOps", "Azure[\\s-]+DevOps", ""],
["ServiceNow", "ServiceNow", ""],
["SDLC", "SDLC", ""],
["ITIL", "ITIL", ""],
["Project management", "Project[\\s-]+management", ""],
["Program management", "Program[\\s-]+management", ""],
["PMP", "PMP", ""],
["Product management", "Product[\\s-]+management", ""],
["Stakeholder management", "Stakeholder[\\s-]+management", ""],
["Risk management", "Risk[\\s-]+management", ""],
["Change management", "Change[\\s-]+management", ""],
["Business analysis", "Business[\\s-]+analysis|business[\\s-]+analyst", ""],
["Requirements gathering", "Requirements[\\s-]+gathering|gathering[\\s-]+requirements|business[\\s-]+requirements", ""],
["User stories", "User[\\s-]+stories|user[\\s-]+story", ""],
["Process improvement", "Process[\\s-]+improvement", ""],
["Visio", "Visio", ""],
["SharePoint", "SharePoint", ""],
["Microsoft 365", "Microsoft[\\s-]+365|office[\\s-]+365|m365", ""],
["Salesforce", "Salesforce|sfdc", ""],
["Apex code", "Apex[\\s-]+code|apex[\\s-]+classes", ""],
["Lightning Web Components", "Lightning[\\s-]+Web[\\s-]+Components|lwc", ""],
["SAP", "", "SAP"],
["SAP S/4HANA", "SAP[\\s-]+S/4HANA|s/4hana|s4hana", ""],
["ABAP", "ABAP", ""],
["SAP FICO", "SAP[\\s-]+FICO|fico", ""],
["Workday", "Workday", ""],
["PeopleSoft", "PeopleSoft", ""],
["Oracle EBS", "Oracle[\\s-]+EBS|e-business[\\s-]+suite", ""],
["NetSuite", "NetSuite", ""],
["Dynamics 365", "Dynamics[\\s-]+365|d365", ""],
["MuleSoft", "MuleSoft", ""],
["Boomi", "Boomi", ""],
["Pega", "Pega", ""],
["Guidewire", "Guidewire", ""],
["Appian", "Appian", ""],
["UiPath", "UiPath|robotic[\\s-]+process[\\s-]+automation", ""],
["Power Automate", "Power[\\s-]+Automate", ""],
["Power Apps", "Power[\\s-]+Apps|powerapps", ""],
["Networking", "Networking|tcp/ip", ""],
["Cisco", "Cisco|ccna|ccnp", ""],
["Routing and switching", "Routing[\\s-]+and[\\s-]+switching|routing[\\s-]+&[\\s-]+switching", ""],
["Firewalls", "Firewalls|firewall|palo[\\s-]+alto|fortinet", ""],
["VPN", "VPN", ""],
["DNS", "DNS", ""],
["SD-WAN", "SD-WAN", ""],
["Load balancing", "Load[\\s-]+balancing|f5", ""],
["Active Directory", "Active[\\s-]+Directory|entra[\\s-]+id|azure[\\s-]+ad", ""],
["Okta", "Okta", ""],
["IAM", "IAM|identity[\\s-]+and[\\s-]+access[\\s-]+management", ""],
["SIEM", "SIEM", ""],
["Penetration testing", "Penetration[\\s-]+testing", ""],
["Vulnerability management", "Vulnerability[\\s-]+management", ""],
["Incident response", "Incident[\\s-]+response", ""],
["NIST", "", "NIST"],
["SOC 2", "SOC[\\s-]+2", ""],
["ISO 27001", "ISO[\\s-]+27001", ""],
["PCI DSS", "PCI[\\s-]+DSS|pci", ""],
["HIPAA", "HIPAA", ""],
["GDPR", "GDPR", ""],
["Cybersecurity", "Cybersecurity|information[\\s-]+security", ""],
["CISSP", "CISSP", ""],
["Help desk", "Help[\\s-]+desk|helpdesk|service[\\s-]+desk", ""],
["Technical support", "Technical[\\s-]+support|desktop[\\s-]+support", ""],
["Troubleshooting", "Troubleshooting", ""],
["Technical writing", "Technical[\\s-]+writing", ""],
["Customer service", "Customer[\\s-]+service", ""],
["Data entry", "Data[\\s-]+entry", ""],
["Account management", "Account[\\s-]+management", ""],
["Salesforce CRM", "Salesforce[\\s-]+CRM|crm", ""],
["Recruiting", "Recruiting|talent[\\s-]+acquisition", ""],
["Payroll", "Payroll", ""],
["Accounts payable", "Accounts[\\s-]+payable", ""],
["Accounts receivable", "Accounts[\\s-]+receivable", ""],
["General ledger", "General[\\s-]+ledger", ""],
["GAAP", "GAAP", ""],
["QuickBooks", "QuickBooks", ""],
["Financial analysis", "Financial[\\s-]+analysis", ""],
["Financial reporting", "Financial[\\s-]+reporting", ""],
["Budgeting", "Budgeting", ""],
["Forecasting", "Forecasting", ""],
["Auditing", "Auditing", ""],
["Tax", "Tax", ""],
["AML", "AML|anti-money[\\s-]+laundering", ""],
["KYC", "KYC", ""],
["Compliance", "Compliance", ""],
["Procurement", "Procurement", ""],
["Supply chain", "Supply[\\s-]+chain", ""],
["Logistics", "Logistics", ""],
["Inventory management", "Inventory[\\s-]+management", ""],
["Lean", "Lean", ""],
["Six Sigma", "Six[\\s-]+Sigma", ""],
["AutoCAD", "AutoCAD", ""],
["SolidWorks", "SolidWorks", ""],
["Revit", "Revit", ""],
["PLC", "PLC", ""],
["GMP", "GMP", ""],
["Clinical trials", "Clinical[\\s-]+trials", ""],
["EHR", "EHR|emr", ""],
["Epic", "Epic", ""]
].map(([name, any, exact]) => [name, [[any, "gi"], [exact, "g"]].filter(([names]) => names)
  .map(([names, how]) => new RegExp("(?<![\\w.#+-])(?:" + names + ")(?![\\w#+]|-\\w)", how))]);

const FLAGS = [
  [
    "\\bU\\.?S\\.? citizen(ship)?\\b|\\bcitizens? only\\b",
    "Mentions US citizenship"
  ],
  [
    "\\b(security|secret|public trust|ts/sci)\\b.{0,20}\\bclearance\\b|\\bTS/SCI\\b",
    "Mentions a security clearance"
  ],
  [
    "\\b(no|not|unable to|cannot|can't|without)\\b.{0,40}\\b(sponsor\\w*|h-?1b)\\b",
    "May not sponsor visas"
  ],
  [
    "\\bW-?2\\s+only\\b|\\bonly\\s+(on\\s+)?W-?2\\b",
    "W2 only"
  ],
  [
    "\\bno\\s+(C2C|corp[- ]to[- ]corp|third part(y|ies))\\b|\\b(C2C|corp[- ]to[- ]corp)\\b.{0,25}\\bnot\\b",
    "No corp-to-corp"
  ],
  [
    "\\blocal (candidates?|only)\\b|\\bmust be local\\b",
    "Local candidates only"
  ]
].map(([pattern, label]) => [new RegExp(pattern, "i"), label]);

const OPTIONAL = /\b(preferred|nice[- ]to[- ]have|a plus|bonus|desired|desirable|good to have)\b/i;
const HEADING = /\b(required|requirements?|must[- ]have|qualifications?|responsibilities|duties|skills|about|benefits|what you|experience)\b/i;
const DEGREES = [[4, "\\bPh\\.?D|\\bdoctorate"], [3, "\\bmaster[’']?s\\b|\\bmaster of\\b|\\bM\\.S\\.|\\bMS in\\b|\\bM\\.?Tech\\b|\\bMBA\\b|\\bMCA\\b"], [2, "\\bbachelor|\\bB\\.S\\.|\\bBS\\b|\\bB\\.A\\.|\\bBA in\\b|\\bB\\.?Tech\\b|\\bB\\.E\\.|\\bBCA\\b"], [1, "\\bassociate[’']?s?\\s+degree"]].map(([level, pattern]) => [level, new RegExp(pattern, "i")]);
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const SPAN = /(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*,?\s*|(\d{1,2})\/)?((?:19|20)\d\d)\s*(?:-|–|—|to|until)\s*(?:(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*,?\s*|(\d{1,2})\/)?((?:19|20)\d\d)|(present|current|now|today))/gi;
const YEARS = /(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*\d{1,2}\s*\+?\s*)?(?:years?|yrs?)\b/gi;
const NOT_TITLE = new Set(["a", "an", "and", "at", "c2c", "for", "hybrid", "i", "ii", "iii", "in", "iv", "jr", "junior", "lead", "level", "local", "of", "on", "only", "onsite", "or", "remote", "senior", "sr", "staff", "the", "to", "us", "usa", "v", "w2", "with"]);

const words = text => text.toLowerCase().replace(/[^\p{L}\p{N}_]+/gu, " ").trim().split(" ").filter(Boolean);

function findSkills(text) {
  return new Set(SKILLS.filter(([, list]) => list.some(p => text.search(p) >= 0)).map(([name]) => name));
}

// Like findSkills, but "Spring Boot" counts once, not as "Spring" as well.
function distinctSkills(text) {
  const spans = SKILLS.flatMap(([name, list]) => list.flatMap(p => [...text.matchAll(p)]).map(m => [m.index, m.index + m[0].length, name]));
  return new Set(spans.filter(([a, b]) => !spans.some(([c, d]) => c <= a && b <= d && d - c > b - a)).map(s => s[2]));
}

// Skills a job asks for and how much each counts: in the title 2, required 1, nice to have 0.5.
function wantedSkills(title, description) {
  const wanted = new Map();
  let optional = false;
  for (const line of description.split("\n")) {
    if (line.length < 70 && (HEADING.test(line) || OPTIONAL.test(line))) optional = OPTIONAL.test(line);
    const weight = optional || OPTIONAL.test(line) ? 0.5 : 1;
    for (const name of distinctSkills(line)) wanted.set(name, Math.max(wanted.get(name) || 0, weight));
  }
  for (const name of distinctSkills(title)) wanted.set(name, 2);
  return wanted;
}

function yearsWorked(text, today) {
  const months = new Set(), now = today.getFullYear() * 12 + today.getMonth() + 1;
  let education = false;
  for (const line of text.split("\n")) {
    const short = line.trim().split(/\s+/).length <= 5;
    if (short && /\beducation\b/i.test(line)) education = true;
    else if (short && /\b(experience|employment|work history|projects|skills)\b/i.test(line)) education = false;
    if (education) continue;
    for (const m of line.matchAll(SPAN)) {
      const month = (name, number, other) => name ? MONTHS.indexOf(name.toLowerCase()) + 1 : number ? Math.min(Math.max(+number, 1), 12) : other;
      const start = m[3] * 12 + month(m[1], m[2], 1), end = m[7] ? now : m[6] * 12 + month(m[4], m[5], 12);
      if (end - start >= 0 && end - start < 600) for (let i = start; i <= Math.min(end, now); i++) months.add(i);
    }
  }
  const said = [...text.matchAll(YEARS)].filter(m => /experience/i.test(text.slice(m.index + m[0].length, m.index + m[0].length + 60)) && +m[1] <= 45).map(m => +m[1]);
  return Math.max(Math.round(months.size / 1.2) / 10, 0, ...said);
}

function yearsWanted(text) {
  return Math.max(0, ...[...text.matchAll(YEARS)].filter(m => +m[1] > 0 && +m[1] <= 20 &&
    /experience/i.test(text.slice(Math.max(0, m.index - 60), m.index + m[0].length + 80))).map(m => +m[1]));
}

const degrees = text => DEGREES.filter(([, p]) => p.test(text)).map(([level]) => level);

// What a job asks for. The website gets these ready-made in jobs.json, so it never needs the full description.
function jobFacts(title, description) {
  const asked = degrees(description);
  return {
    skills: Object.fromEntries(wantedSkills(title, description)), years: yearsWanted(description), degree: asked.length ? Math.min(...asked) : 0,
    equal: /\bor equivalent\b|\bequivalent (work |practical )?experience\b/i.test(description),
    flags: FLAGS.filter(([p]) => p.test(title + "\n" + description)).map(([, label]) => label)
  };
}

const scoreJob = (title, description, resume, today) => scoreFacts(title, jobFacts(title, description), resume, today);

function scoreFacts(title, facts, resume, today = new Date()) {
  const wanted = new Map(Object.entries(facts.skills)), have = findSkills(resume);
  const order = [...wanted.keys()].sort((a, b) => wanted.get(b) - wanted.get(a) || (a < b ? -1 : 1));
  const result = {
    score: null, have: order.filter(n => have.has(n)), missing: order.filter(n => !have.has(n) && wanted.get(n) >= 1),
    nice: order.filter(n => !have.has(n) && wanted.get(n) < 1), parts: [],
    flags: facts.flags
  };
  if (wanted.size < 3) return result;
  const sum = list => list.reduce((a, b) => a + b, 0);
  const skills = sum(result.have.map(n => wanted.get(n))) / sum([...wanted.values()]);
  const parts = [["Skills", 40, skills, `${result.have.length} of ${wanted.size} skills found in your resume`]];
  const need = facts.years;
  if (need) {
    const got = yearsWorked(resume, today), related = Math.min(1, skills * 2); // years in a different field count for less
    parts.push(["Experience", 30, Math.min(1, got / need) * related, `Asks for ${need}+ years. Your resume shows about ${got}` + (related < 1 ? ", counted for less because few skills match" : "")]);
  }
  const role = new Set(words(title.split(/[|(\[{]| [-–—] /)[0]).filter(w => !NOT_TITLE.has(w) && !/^\d+$/.test(w)));
  if (role.size) {
    const close = Math.max(0, ...resume.split("\n").filter(l => l.length < 120).map(l => { const s = new Set(words(l)); return [...role].filter(w => s.has(w)).length / role.size; }));
    parts.push(["Job title", 15, close, close >= 0.6 ? "Close to a title in your resume" : "Different from the titles in your resume"]);
  }
  if (facts.degree) {
    const met = Math.max(0, ...degrees(resume)) >= facts.degree, equal = facts.equal;
    parts.push(["Education", 10, met ? 1 : equal ? 0.6 : 0.2, met ? "Meets the degree it asks for" : equal ? "Asks for a degree, or equal experience" : "Asks for a degree not found in your resume"]);
  }
  const clear = [/\S+@\S+\.\w+/, /\b(experience|employment)\b/i, /\bskills\b/i, /\beducation\b/i].filter(p => p.test(resume)).length / 4;
  parts.push(["Easy to read", 5, clear, clear === 1 ? "Software can find your main sections" : "Add clear Skills, Experience and Education headings, and your email"]);
  result.score = Math.round(100 * sum(parts.map(p => p[1] * p[2])) / sum(parts.map(p => p[1])));
  result.parts = parts.map(([name, , value, note]) => ({ name, value: Math.round(value * 100), note }));
  return result;
}

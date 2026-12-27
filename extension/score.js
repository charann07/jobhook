// Works out the match score. Everything here runs in your browser and nothing is sent anywhere.

// [skill, pattern]
const SKILLS = [
["Java", "(?<![\\w.#+-])(?:(?i:Java))(?![\\w#+]|-\\w)"],
["JavaScript", "(?<![\\w.#+-])(?:(?i:JavaScript)|(?i:ecmascript))(?![\\w#+]|-\\w)"],
["TypeScript", "(?<![\\w.#+-])(?:(?i:TypeScript))(?![\\w#+]|-\\w)"],
["Python", "(?<![\\w.#+-])(?:(?i:Python))(?![\\w#+]|-\\w)"],
["C#", "(?<![\\w.#+-])(?:(?i:C\\#)|(?i:c[\\s-]+sharp))(?![\\w#+]|-\\w)"],
["C++", "(?<![\\w.#+-])(?:(?i:C\\+\\+))(?![\\w#+]|-\\w)"],
["C language", "(?<![\\w.#+-])(?:C[\\s-]+language|(?i:C[\\s-]+programming))(?![\\w#+]|-\\w)"],
["Golang", "(?<![\\w.#+-])(?:(?i:Golang)|(?i:go[\\s-]+lang))(?![\\w#+]|-\\w)"],
["Ruby", "(?<![\\w.#+-])(?:(?i:Ruby))(?![\\w#+]|-\\w)"],
["Ruby on Rails", "(?<![\\w.#+-])(?:(?i:Ruby[\\s-]+on[\\s-]+Rails)|(?i:rails))(?![\\w#+]|-\\w)"],
["PHP", "(?<![\\w.#+-])(?:(?i:PHP))(?![\\w#+]|-\\w)"],
["Scala", "(?<![\\w.#+-])(?:(?i:Scala))(?![\\w#+]|-\\w)"],
["Kotlin", "(?<![\\w.#+-])(?:(?i:Kotlin))(?![\\w#+]|-\\w)"],
["Swift", "(?<![\\w.#+-])(?:Swift)(?![\\w#+]|-\\w)"],
["Objective-C", "(?<![\\w.#+-])(?:(?i:Objective\\-C))(?![\\w#+]|-\\w)"],
["Perl", "(?<![\\w.#+-])(?:(?i:Perl))(?![\\w#+]|-\\w)"],
["Rust", "(?<![\\w.#+-])(?:Rust)(?![\\w#+]|-\\w)"],
["Bash", "(?<![\\w.#+-])(?:(?i:Bash)|(?i:shell[\\s-]+script)|(?i:shell[\\s-]+scripting))(?![\\w#+]|-\\w)"],
["PowerShell", "(?<![\\w.#+-])(?:(?i:PowerShell))(?![\\w#+]|-\\w)"],
["SQL", "(?<![\\w.#+-])(?:(?i:SQL))(?![\\w#+]|-\\w)"],
["PL/SQL", "(?<![\\w.#+-])(?:(?i:PL/SQL)|(?i:plsql))(?![\\w#+]|-\\w)"],
["T-SQL", "(?<![\\w.#+-])(?:(?i:T\\-SQL)|(?i:tsql))(?![\\w#+]|-\\w)"],
["HTML", "(?<![\\w.#+-])(?:(?i:HTML)|(?i:html5))(?![\\w#+]|-\\w)"],
["CSS", "(?<![\\w.#+-])(?:(?i:CSS)|(?i:css3))(?![\\w#+]|-\\w)"],
["SAS", "(?<![\\w.#+-])(?:SAS)(?![\\w#+]|-\\w)"],
["MATLAB", "(?<![\\w.#+-])(?:(?i:MATLAB))(?![\\w#+]|-\\w)"],
["COBOL", "(?<![\\w.#+-])(?:(?i:COBOL))(?![\\w#+]|-\\w)"],
["VBA", "(?<![\\w.#+-])(?:(?i:VBA))(?![\\w#+]|-\\w)"],
["React", "(?<![\\w.#+-])(?:(?i:React)|(?i:react\\.js)|(?i:reactjs))(?![\\w#+]|-\\w)"],
["React Native", "(?<![\\w.#+-])(?:(?i:React[\\s-]+Native))(?![\\w#+]|-\\w)"],
["Angular", "(?<![\\w.#+-])(?:(?i:Angular)|(?i:angularjs)|(?i:angular\\.js))(?![\\w#+]|-\\w)"],
["Vue", "(?<![\\w.#+-])(?:(?i:Vue)|(?i:vue\\.js)|(?i:vuejs))(?![\\w#+]|-\\w)"],
["Next.js", "(?<![\\w.#+-])(?:(?i:Next\\.js)|(?i:nextjs))(?![\\w#+]|-\\w)"],
["Node.js", "(?<![\\w.#+-])(?:(?i:Node\\.js)|(?i:nodejs)|(?i:node[\\s-]+js))(?![\\w#+]|-\\w)"],
["Express.js", "(?<![\\w.#+-])(?:(?i:Express\\.js)|(?i:expressjs))(?![\\w#+]|-\\w)"],
["jQuery", "(?<![\\w.#+-])(?:(?i:jQuery))(?![\\w#+]|-\\w)"],
["Redux", "(?<![\\w.#+-])(?:(?i:Redux))(?![\\w#+]|-\\w)"],
["Webpack", "(?<![\\w.#+-])(?:(?i:Webpack))(?![\\w#+]|-\\w)"],
["Bootstrap", "(?<![\\w.#+-])(?:(?i:Bootstrap))(?![\\w#+]|-\\w)"],
["Tailwind", "(?<![\\w.#+-])(?:(?i:Tailwind))(?![\\w#+]|-\\w)"],
["Spring Boot", "(?<![\\w.#+-])(?:(?i:Spring[\\s-]+Boot)|(?i:springboot))(?![\\w#+]|-\\w)"],
["Spring", "(?<![\\w.#+-])(?:Spring|(?i:spring[\\s-]+framework)|(?i:spring[\\s-]+mvc))(?![\\w#+]|-\\w)"],
["Hibernate", "(?<![\\w.#+-])(?:(?i:Hibernate))(?![\\w#+]|-\\w)"],
["J2EE", "(?<![\\w.#+-])(?:(?i:J2EE)|(?i:java[\\s-]+ee)|(?i:jakarta[\\s-]+ee))(?![\\w#+]|-\\w)"],
["JPA", "(?<![\\w.#+-])(?:(?i:JPA))(?![\\w#+]|-\\w)"],
["JUnit", "(?<![\\w.#+-])(?:(?i:JUnit))(?![\\w#+]|-\\w)"],
["Maven", "(?<![\\w.#+-])(?:(?i:Maven))(?![\\w#+]|-\\w)"],
["Gradle", "(?<![\\w.#+-])(?:(?i:Gradle))(?![\\w#+]|-\\w)"],
[".NET", "(?<![\\w.#+-])(?:(?i:\\.NET)|(?i:dotnet)|(?i:\\.net[\\s-]+core)|(?i:asp\\.net))(?![\\w#+]|-\\w)"],
["Entity Framework", "(?<![\\w.#+-])(?:(?i:Entity[\\s-]+Framework))(?![\\w#+]|-\\w)"],
["Django", "(?<![\\w.#+-])(?:(?i:Django))(?![\\w#+]|-\\w)"],
["Flask", "(?<![\\w.#+-])(?:(?i:Flask))(?![\\w#+]|-\\w)"],
["FastAPI", "(?<![\\w.#+-])(?:(?i:FastAPI))(?![\\w#+]|-\\w)"],
["Laravel", "(?<![\\w.#+-])(?:(?i:Laravel))(?![\\w#+]|-\\w)"],
["GraphQL", "(?<![\\w.#+-])(?:(?i:GraphQL))(?![\\w#+]|-\\w)"],
["REST", "(?<![\\w.#+-])(?:REST|(?i:restful)|(?i:rest[\\s-]+api)|(?i:rest[\\s-]+apis))(?![\\w#+]|-\\w)"],
["SOAP", "(?<![\\w.#+-])(?:SOAP)(?![\\w#+]|-\\w)"],
["Microservices", "(?<![\\w.#+-])(?:(?i:Microservices)|(?i:micro[\\s-]+services)|(?i:microservice))(?![\\w#+]|-\\w)"],
["Kafka", "(?<![\\w.#+-])(?:(?i:Kafka))(?![\\w#+]|-\\w)"],
["RabbitMQ", "(?<![\\w.#+-])(?:(?i:RabbitMQ))(?![\\w#+]|-\\w)"],
["ActiveMQ", "(?<![\\w.#+-])(?:(?i:ActiveMQ))(?![\\w#+]|-\\w)"],
["gRPC", "(?<![\\w.#+-])(?:(?i:gRPC))(?![\\w#+]|-\\w)"],
["OAuth", "(?<![\\w.#+-])(?:(?i:OAuth)|(?i:oauth2))(?![\\w#+]|-\\w)"],
["WebSphere", "(?<![\\w.#+-])(?:(?i:WebSphere))(?![\\w#+]|-\\w)"],
["WebLogic", "(?<![\\w.#+-])(?:(?i:WebLogic))(?![\\w#+]|-\\w)"],
["Tomcat", "(?<![\\w.#+-])(?:(?i:Tomcat))(?![\\w#+]|-\\w)"],
["Nginx", "(?<![\\w.#+-])(?:(?i:Nginx))(?![\\w#+]|-\\w)"],
["AWS", "(?<![\\w.#+-])(?:(?i:AWS)|(?i:amazon[\\s-]+web[\\s-]+services))(?![\\w#+]|-\\w)"],
["Azure", "(?<![\\w.#+-])(?:(?i:Azure))(?![\\w#+]|-\\w)"],
["GCP", "(?<![\\w.#+-])(?:(?i:GCP)|(?i:google[\\s-]+cloud))(?![\\w#+]|-\\w)"],
["AWS Lambda", "(?<![\\w.#+-])(?:(?i:AWS[\\s-]+Lambda))(?![\\w#+]|-\\w)"],
["EC2", "(?<![\\w.#+-])(?:(?i:EC2))(?![\\w#+]|-\\w)"],
["S3", "(?<![\\w.#+-])(?:(?i:S3))(?![\\w#+]|-\\w)"],
["Docker", "(?<![\\w.#+-])(?:(?i:Docker)|(?i:containerization))(?![\\w#+]|-\\w)"],
["Kubernetes", "(?<![\\w.#+-])(?:(?i:Kubernetes)|(?i:k8s)|(?i:eks)|(?i:aks)|(?i:gke))(?![\\w#+]|-\\w)"],
["OpenShift", "(?<![\\w.#+-])(?:(?i:OpenShift))(?![\\w#+]|-\\w)"],
["Terraform", "(?<![\\w.#+-])(?:(?i:Terraform))(?![\\w#+]|-\\w)"],
["CloudFormation", "(?<![\\w.#+-])(?:(?i:CloudFormation))(?![\\w#+]|-\\w)"],
["Ansible", "(?<![\\w.#+-])(?:(?i:Ansible))(?![\\w#+]|-\\w)"],
["Puppet", "(?<![\\w.#+-])(?:Puppet)(?![\\w#+]|-\\w)"],
["Chef", "(?<![\\w.#+-])(?:Chef)(?![\\w#+]|-\\w)"],
["Jenkins", "(?<![\\w.#+-])(?:(?i:Jenkins))(?![\\w#+]|-\\w)"],
["GitLab", "(?<![\\w.#+-])(?:(?i:GitLab))(?![\\w#+]|-\\w)"],
["GitHub", "(?<![\\w.#+-])(?:(?i:GitHub))(?![\\w#+]|-\\w)"],
["Git", "(?<![\\w.#+-])(?:Git)(?![\\w#+]|-\\w)"],
["Bitbucket", "(?<![\\w.#+-])(?:(?i:Bitbucket))(?![\\w#+]|-\\w)"],
["CI/CD", "(?<![\\w.#+-])(?:(?i:CI/CD)|(?i:ci[\\s-]+cd)|(?i:continuous[\\s-]+integration))(?![\\w#+]|-\\w)"],
["DevOps", "(?<![\\w.#+-])(?:(?i:DevOps))(?![\\w#+]|-\\w)"],
["SRE", "(?<![\\w.#+-])(?:(?i:SRE)|(?i:site[\\s-]+reliability))(?![\\w#+]|-\\w)"],
["ArgoCD", "(?<![\\w.#+-])(?:(?i:ArgoCD)|(?i:argo[\\s-]+cd))(?![\\w#+]|-\\w)"],
["Helm", "(?<![\\w.#+-])(?:(?i:Helm))(?![\\w#+]|-\\w)"],
["Prometheus", "(?<![\\w.#+-])(?:(?i:Prometheus))(?![\\w#+]|-\\w)"],
["Grafana", "(?<![\\w.#+-])(?:(?i:Grafana))(?![\\w#+]|-\\w)"],
["Splunk", "(?<![\\w.#+-])(?:(?i:Splunk))(?![\\w#+]|-\\w)"],
["Datadog", "(?<![\\w.#+-])(?:(?i:Datadog))(?![\\w#+]|-\\w)"],
["New Relic", "(?<![\\w.#+-])(?:(?i:New[\\s-]+Relic))(?![\\w#+]|-\\w)"],
["Dynatrace", "(?<![\\w.#+-])(?:(?i:Dynatrace))(?![\\w#+]|-\\w)"],
["ELK", "(?<![\\w.#+-])(?:(?i:ELK)|(?i:elastic[\\s-]+stack)|(?i:kibana))(?![\\w#+]|-\\w)"],
["Linux", "(?<![\\w.#+-])(?:(?i:Linux)|(?i:rhel)|(?i:red[\\s-]+hat)|(?i:ubuntu))(?![\\w#+]|-\\w)"],
["Unix", "(?<![\\w.#+-])(?:(?i:Unix))(?![\\w#+]|-\\w)"],
["Windows Server", "(?<![\\w.#+-])(?:(?i:Windows[\\s-]+Server))(?![\\w#+]|-\\w)"],
["VMware", "(?<![\\w.#+-])(?:(?i:VMware)|(?i:vsphere))(?![\\w#+]|-\\w)"],
["Hyper-V", "(?<![\\w.#+-])(?:(?i:Hyper\\-V))(?![\\w#+]|-\\w)"],
["Citrix", "(?<![\\w.#+-])(?:(?i:Citrix))(?![\\w#+]|-\\w)"],
["Oracle", "(?<![\\w.#+-])(?:(?i:Oracle))(?![\\w#+]|-\\w)"],
["MySQL", "(?<![\\w.#+-])(?:(?i:MySQL))(?![\\w#+]|-\\w)"],
["PostgreSQL", "(?<![\\w.#+-])(?:(?i:PostgreSQL)|(?i:postgres))(?![\\w#+]|-\\w)"],
["SQL Server", "(?<![\\w.#+-])(?:(?i:SQL[\\s-]+Server)|(?i:ms[\\s-]+sql)|(?i:mssql))(?![\\w#+]|-\\w)"],
["MongoDB", "(?<![\\w.#+-])(?:(?i:MongoDB))(?![\\w#+]|-\\w)"],
["DynamoDB", "(?<![\\w.#+-])(?:(?i:DynamoDB))(?![\\w#+]|-\\w)"],
["Cassandra", "(?<![\\w.#+-])(?:(?i:Cassandra))(?![\\w#+]|-\\w)"],
["Redis", "(?<![\\w.#+-])(?:(?i:Redis))(?![\\w#+]|-\\w)"],
["Elasticsearch", "(?<![\\w.#+-])(?:(?i:Elasticsearch))(?![\\w#+]|-\\w)"],
["DB2", "(?<![\\w.#+-])(?:(?i:DB2))(?![\\w#+]|-\\w)"],
["Snowflake", "(?<![\\w.#+-])(?:(?i:Snowflake))(?![\\w#+]|-\\w)"],
["Redshift", "(?<![\\w.#+-])(?:(?i:Redshift))(?![\\w#+]|-\\w)"],
["BigQuery", "(?<![\\w.#+-])(?:(?i:BigQuery))(?![\\w#+]|-\\w)"],
["Databricks", "(?<![\\w.#+-])(?:(?i:Databricks))(?![\\w#+]|-\\w)"],
["Teradata", "(?<![\\w.#+-])(?:(?i:Teradata))(?![\\w#+]|-\\w)"],
["NoSQL", "(?<![\\w.#+-])(?:(?i:NoSQL))(?![\\w#+]|-\\w)"],
["Neo4j", "(?<![\\w.#+-])(?:(?i:Neo4j))(?![\\w#+]|-\\w)"],
["Spark", "(?<![\\w.#+-])(?:(?i:Spark)|(?i:pyspark)|(?i:apache[\\s-]+spark))(?![\\w#+]|-\\w)"],
["Hadoop", "(?<![\\w.#+-])(?:(?i:Hadoop))(?![\\w#+]|-\\w)"],
["Hive", "(?<![\\w.#+-])(?:(?i:Hive))(?![\\w#+]|-\\w)"],
["Airflow", "(?<![\\w.#+-])(?:(?i:Airflow))(?![\\w#+]|-\\w)"],
["dbt", "(?<![\\w.#+-])(?:dbt)(?![\\w#+]|-\\w)"],
["ETL", "(?<![\\w.#+-])(?:(?i:ETL)|(?i:elt))(?![\\w#+]|-\\w)"],
["Informatica", "(?<![\\w.#+-])(?:(?i:Informatica))(?![\\w#+]|-\\w)"],
["Talend", "(?<![\\w.#+-])(?:(?i:Talend))(?![\\w#+]|-\\w)"],
["SSIS", "(?<![\\w.#+-])(?:(?i:SSIS))(?![\\w#+]|-\\w)"],
["SSRS", "(?<![\\w.#+-])(?:(?i:SSRS))(?![\\w#+]|-\\w)"],
["SSAS", "(?<![\\w.#+-])(?:(?i:SSAS))(?![\\w#+]|-\\w)"],
["Data warehousing", "(?<![\\w.#+-])(?:(?i:Data[\\s-]+warehousing)|(?i:data[\\s-]+warehouse))(?![\\w#+]|-\\w)"],
["Data modeling", "(?<![\\w.#+-])(?:(?i:Data[\\s-]+modeling)|(?i:data[\\s-]+modelling))(?![\\w#+]|-\\w)"],
["Data pipelines", "(?<![\\w.#+-])(?:(?i:Data[\\s-]+pipelines)|(?i:data[\\s-]+pipeline))(?![\\w#+]|-\\w)"],
["Data governance", "(?<![\\w.#+-])(?:(?i:Data[\\s-]+governance))(?![\\w#+]|-\\w)"],
["Tableau", "(?<![\\w.#+-])(?:(?i:Tableau))(?![\\w#+]|-\\w)"],
["Power BI", "(?<![\\w.#+-])(?:(?i:Power[\\s-]+BI)|(?i:powerbi))(?![\\w#+]|-\\w)"],
["Looker", "(?<![\\w.#+-])(?:(?i:Looker))(?![\\w#+]|-\\w)"],
["Qlik", "(?<![\\w.#+-])(?:(?i:Qlik)|(?i:qlikview)|(?i:qlik[\\s-]+sense))(?![\\w#+]|-\\w)"],
["Excel", "(?<![\\w.#+-])(?:Excel(?!\\s+(?:in|at|as)\\b))(?![\\w#+]|-\\w)"],
["Data analysis", "(?<![\\w.#+-])(?:(?i:Data[\\s-]+analysis)|(?i:data[\\s-]+analytics))(?![\\w#+]|-\\w)"],
["Statistics", "(?<![\\w.#+-])(?:(?i:Statistics)|(?i:statistical[\\s-]+analysis))(?![\\w#+]|-\\w)"],
["Machine learning", "(?<![\\w.#+-])(?:(?i:Machine[\\s-]+learning))(?![\\w#+]|-\\w)"],
["Deep learning", "(?<![\\w.#+-])(?:(?i:Deep[\\s-]+learning))(?![\\w#+]|-\\w)"],
["NLP", "(?<![\\w.#+-])(?:(?i:NLP)|(?i:natural[\\s-]+language[\\s-]+processing))(?![\\w#+]|-\\w)"],
["Computer vision", "(?<![\\w.#+-])(?:(?i:Computer[\\s-]+vision))(?![\\w#+]|-\\w)"],
["TensorFlow", "(?<![\\w.#+-])(?:(?i:TensorFlow))(?![\\w#+]|-\\w)"],
["PyTorch", "(?<![\\w.#+-])(?:(?i:PyTorch))(?![\\w#+]|-\\w)"],
["scikit-learn", "(?<![\\w.#+-])(?:(?i:scikit\\-learn)|(?i:sklearn))(?![\\w#+]|-\\w)"],
["Pandas", "(?<![\\w.#+-])(?:(?i:Pandas))(?![\\w#+]|-\\w)"],
["NumPy", "(?<![\\w.#+-])(?:(?i:NumPy))(?![\\w#+]|-\\w)"],
["Generative AI", "(?<![\\w.#+-])(?:(?i:Generative[\\s-]+AI)|(?i:genai)|(?i:gen[\\s-]+ai))(?![\\w#+]|-\\w)"],
["LLM", "(?<![\\w.#+-])(?:(?i:LLM)|(?i:llms)|(?i:large[\\s-]+language[\\s-]+models))(?![\\w#+]|-\\w)"],
["RAG", "(?<![\\w.#+-])(?:(?i:RAG)|(?i:retrieval[\\s-]+augmented[\\s-]+generation))(?![\\w#+]|-\\w)"],
["LangChain", "(?<![\\w.#+-])(?:(?i:LangChain))(?![\\w#+]|-\\w)"],
["MLOps", "(?<![\\w.#+-])(?:(?i:MLOps))(?![\\w#+]|-\\w)"],
["Prompt engineering", "(?<![\\w.#+-])(?:(?i:Prompt[\\s-]+engineering))(?![\\w#+]|-\\w)"],
["Selenium", "(?<![\\w.#+-])(?:(?i:Selenium))(?![\\w#+]|-\\w)"],
["Cypress", "(?<![\\w.#+-])(?:(?i:Cypress))(?![\\w#+]|-\\w)"],
["Playwright", "(?<![\\w.#+-])(?:(?i:Playwright))(?![\\w#+]|-\\w)"],
["Appium", "(?<![\\w.#+-])(?:(?i:Appium))(?![\\w#+]|-\\w)"],
["Postman", "(?<![\\w.#+-])(?:(?i:Postman))(?![\\w#+]|-\\w)"],
["Cucumber", "(?<![\\w.#+-])(?:(?i:Cucumber)|(?i:bdd))(?![\\w#+]|-\\w)"],
["TestNG", "(?<![\\w.#+-])(?:(?i:TestNG))(?![\\w#+]|-\\w)"],
["JMeter", "(?<![\\w.#+-])(?:(?i:JMeter))(?![\\w#+]|-\\w)"],
["LoadRunner", "(?<![\\w.#+-])(?:(?i:LoadRunner))(?![\\w#+]|-\\w)"],
["Test automation", "(?<![\\w.#+-])(?:(?i:Test[\\s-]+automation)|(?i:automation[\\s-]+testing)|(?i:automated[\\s-]+testing))(?![\\w#+]|-\\w)"],
["Manual testing", "(?<![\\w.#+-])(?:(?i:Manual[\\s-]+testing))(?![\\w#+]|-\\w)"],
["Regression testing", "(?<![\\w.#+-])(?:(?i:Regression[\\s-]+testing))(?![\\w#+]|-\\w)"],
["UAT", "(?<![\\w.#+-])(?:(?i:UAT)|(?i:user[\\s-]+acceptance[\\s-]+testing))(?![\\w#+]|-\\w)"],
["Quality assurance", "(?<![\\w.#+-])(?:(?i:Quality[\\s-]+assurance)|(?i:qa[\\s-]+testing))(?![\\w#+]|-\\w)"],
["TDD", "(?<![\\w.#+-])(?:(?i:TDD)|(?i:test[\\s-]+driven[\\s-]+development))(?![\\w#+]|-\\w)"],
["iOS", "(?<![\\w.#+-])(?:(?i:iOS))(?![\\w#+]|-\\w)"],
["Android", "(?<![\\w.#+-])(?:(?i:Android))(?![\\w#+]|-\\w)"],
["Flutter", "(?<![\\w.#+-])(?:(?i:Flutter))(?![\\w#+]|-\\w)"],
["Xamarin", "(?<![\\w.#+-])(?:(?i:Xamarin))(?![\\w#+]|-\\w)"],
["Figma", "(?<![\\w.#+-])(?:(?i:Figma))(?![\\w#+]|-\\w)"],
["Sketch", "(?<![\\w.#+-])(?:(?i:Sketch))(?![\\w#+]|-\\w)"],
["UX design", "(?<![\\w.#+-])(?:(?i:UX[\\s-]+design)|(?i:user[\\s-]+experience))(?![\\w#+]|-\\w)"],
["UI design", "(?<![\\w.#+-])(?:(?i:UI[\\s-]+design)|(?i:user[\\s-]+interface[\\s-]+design))(?![\\w#+]|-\\w)"],
["Wireframing", "(?<![\\w.#+-])(?:(?i:Wireframing)|(?i:wireframes))(?![\\w#+]|-\\w)"],
["Photoshop", "(?<![\\w.#+-])(?:(?i:Photoshop)|(?i:adobe[\\s-]+creative[\\s-]+suite))(?![\\w#+]|-\\w)"],
["Accessibility", "(?<![\\w.#+-])(?:(?i:Accessibility)|(?i:wcag))(?![\\w#+]|-\\w)"],
["Agile", "(?<![\\w.#+-])(?:(?i:Agile))(?![\\w#+]|-\\w)"],
["Scrum", "(?<![\\w.#+-])(?:(?i:Scrum))(?![\\w#+]|-\\w)"],
["Kanban", "(?<![\\w.#+-])(?:(?i:Kanban))(?![\\w#+]|-\\w)"],
["SAFe", "(?<![\\w.#+-])(?:(?i:SAFe))(?![\\w#+]|-\\w)"],
["Waterfall", "(?<![\\w.#+-])(?:(?i:Waterfall))(?![\\w#+]|-\\w)"],
["Jira", "(?<![\\w.#+-])(?:(?i:Jira))(?![\\w#+]|-\\w)"],
["Confluence", "(?<![\\w.#+-])(?:(?i:Confluence))(?![\\w#+]|-\\w)"],
["Azure DevOps", "(?<![\\w.#+-])(?:(?i:Azure[\\s-]+DevOps))(?![\\w#+]|-\\w)"],
["ServiceNow", "(?<![\\w.#+-])(?:(?i:ServiceNow))(?![\\w#+]|-\\w)"],
["SDLC", "(?<![\\w.#+-])(?:(?i:SDLC))(?![\\w#+]|-\\w)"],
["ITIL", "(?<![\\w.#+-])(?:(?i:ITIL))(?![\\w#+]|-\\w)"],
["Project management", "(?<![\\w.#+-])(?:(?i:Project[\\s-]+management))(?![\\w#+]|-\\w)"],
["Program management", "(?<![\\w.#+-])(?:(?i:Program[\\s-]+management))(?![\\w#+]|-\\w)"],
["PMP", "(?<![\\w.#+-])(?:(?i:PMP))(?![\\w#+]|-\\w)"],
["Product management", "(?<![\\w.#+-])(?:(?i:Product[\\s-]+management))(?![\\w#+]|-\\w)"],
["Stakeholder management", "(?<![\\w.#+-])(?:(?i:Stakeholder[\\s-]+management))(?![\\w#+]|-\\w)"],
["Risk management", "(?<![\\w.#+-])(?:(?i:Risk[\\s-]+management))(?![\\w#+]|-\\w)"],
["Change management", "(?<![\\w.#+-])(?:(?i:Change[\\s-]+management))(?![\\w#+]|-\\w)"],
["Business analysis", "(?<![\\w.#+-])(?:(?i:Business[\\s-]+analysis)|(?i:business[\\s-]+analyst))(?![\\w#+]|-\\w)"],
["Requirements gathering", "(?<![\\w.#+-])(?:(?i:Requirements[\\s-]+gathering)|(?i:gathering[\\s-]+requirements)|(?i:business[\\s-]+requirements))(?![\\w#+]|-\\w)"],
["User stories", "(?<![\\w.#+-])(?:(?i:User[\\s-]+stories)|(?i:user[\\s-]+story))(?![\\w#+]|-\\w)"],
["Process improvement", "(?<![\\w.#+-])(?:(?i:Process[\\s-]+improvement))(?![\\w#+]|-\\w)"],
["Visio", "(?<![\\w.#+-])(?:(?i:Visio))(?![\\w#+]|-\\w)"],
["SharePoint", "(?<![\\w.#+-])(?:(?i:SharePoint))(?![\\w#+]|-\\w)"],
["Microsoft 365", "(?<![\\w.#+-])(?:(?i:Microsoft[\\s-]+365)|(?i:office[\\s-]+365)|(?i:m365))(?![\\w#+]|-\\w)"],
["Salesforce", "(?<![\\w.#+-])(?:(?i:Salesforce)|(?i:sfdc))(?![\\w#+]|-\\w)"],
["Apex code", "(?<![\\w.#+-])(?:(?i:Apex[\\s-]+code)|(?i:apex[\\s-]+classes))(?![\\w#+]|-\\w)"],
["Lightning Web Components", "(?<![\\w.#+-])(?:(?i:Lightning[\\s-]+Web[\\s-]+Components)|(?i:lwc))(?![\\w#+]|-\\w)"],
["SAP", "(?<![\\w.#+-])(?:SAP)(?![\\w#+]|-\\w)"],
["SAP S/4HANA", "(?<![\\w.#+-])(?:(?i:SAP[\\s-]+S/4HANA)|(?i:s/4hana)|(?i:s4hana))(?![\\w#+]|-\\w)"],
["ABAP", "(?<![\\w.#+-])(?:(?i:ABAP))(?![\\w#+]|-\\w)"],
["SAP FICO", "(?<![\\w.#+-])(?:(?i:SAP[\\s-]+FICO)|(?i:fico))(?![\\w#+]|-\\w)"],
["Workday", "(?<![\\w.#+-])(?:(?i:Workday))(?![\\w#+]|-\\w)"],
["PeopleSoft", "(?<![\\w.#+-])(?:(?i:PeopleSoft))(?![\\w#+]|-\\w)"],
["Oracle EBS", "(?<![\\w.#+-])(?:(?i:Oracle[\\s-]+EBS)|(?i:e\\-business[\\s-]+suite))(?![\\w#+]|-\\w)"],
["NetSuite", "(?<![\\w.#+-])(?:(?i:NetSuite))(?![\\w#+]|-\\w)"],
["Dynamics 365", "(?<![\\w.#+-])(?:(?i:Dynamics[\\s-]+365)|(?i:d365))(?![\\w#+]|-\\w)"],
["MuleSoft", "(?<![\\w.#+-])(?:(?i:MuleSoft))(?![\\w#+]|-\\w)"],
["Boomi", "(?<![\\w.#+-])(?:(?i:Boomi))(?![\\w#+]|-\\w)"],
["Pega", "(?<![\\w.#+-])(?:(?i:Pega))(?![\\w#+]|-\\w)"],
["Guidewire", "(?<![\\w.#+-])(?:(?i:Guidewire))(?![\\w#+]|-\\w)"],
["Appian", "(?<![\\w.#+-])(?:(?i:Appian))(?![\\w#+]|-\\w)"],
["UiPath", "(?<![\\w.#+-])(?:(?i:UiPath)|(?i:robotic[\\s-]+process[\\s-]+automation))(?![\\w#+]|-\\w)"],
["Power Automate", "(?<![\\w.#+-])(?:(?i:Power[\\s-]+Automate))(?![\\w#+]|-\\w)"],
["Power Apps", "(?<![\\w.#+-])(?:(?i:Power[\\s-]+Apps)|(?i:powerapps))(?![\\w#+]|-\\w)"],
["Networking", "(?<![\\w.#+-])(?:(?i:Networking)|(?i:tcp/ip))(?![\\w#+]|-\\w)"],
["Cisco", "(?<![\\w.#+-])(?:(?i:Cisco)|(?i:ccna)|(?i:ccnp))(?![\\w#+]|-\\w)"],
["Routing and switching", "(?<![\\w.#+-])(?:(?i:Routing[\\s-]+and[\\s-]+switching)|(?i:routing[\\s-]+\\&[\\s-]+switching))(?![\\w#+]|-\\w)"],
["Firewalls", "(?<![\\w.#+-])(?:(?i:Firewalls)|(?i:firewall)|(?i:palo[\\s-]+alto)|(?i:fortinet))(?![\\w#+]|-\\w)"],
["VPN", "(?<![\\w.#+-])(?:(?i:VPN))(?![\\w#+]|-\\w)"],
["DNS", "(?<![\\w.#+-])(?:(?i:DNS))(?![\\w#+]|-\\w)"],
["SD-WAN", "(?<![\\w.#+-])(?:(?i:SD\\-WAN))(?![\\w#+]|-\\w)"],
["Load balancing", "(?<![\\w.#+-])(?:(?i:Load[\\s-]+balancing)|(?i:f5))(?![\\w#+]|-\\w)"],
["Active Directory", "(?<![\\w.#+-])(?:(?i:Active[\\s-]+Directory)|(?i:entra[\\s-]+id)|(?i:azure[\\s-]+ad))(?![\\w#+]|-\\w)"],
["Okta", "(?<![\\w.#+-])(?:(?i:Okta))(?![\\w#+]|-\\w)"],
["IAM", "(?<![\\w.#+-])(?:(?i:IAM)|(?i:identity[\\s-]+and[\\s-]+access[\\s-]+management))(?![\\w#+]|-\\w)"],
["SIEM", "(?<![\\w.#+-])(?:(?i:SIEM))(?![\\w#+]|-\\w)"],
["Penetration testing", "(?<![\\w.#+-])(?:(?i:Penetration[\\s-]+testing))(?![\\w#+]|-\\w)"],
["Vulnerability management", "(?<![\\w.#+-])(?:(?i:Vulnerability[\\s-]+management))(?![\\w#+]|-\\w)"],
["Incident response", "(?<![\\w.#+-])(?:(?i:Incident[\\s-]+response))(?![\\w#+]|-\\w)"],
["NIST", "(?<![\\w.#+-])(?:NIST)(?![\\w#+]|-\\w)"],
["SOC 2", "(?<![\\w.#+-])(?:(?i:SOC[\\s-]+2))(?![\\w#+]|-\\w)"],
["ISO 27001", "(?<![\\w.#+-])(?:(?i:ISO[\\s-]+27001))(?![\\w#+]|-\\w)"],
["PCI DSS", "(?<![\\w.#+-])(?:(?i:PCI[\\s-]+DSS)|(?i:pci))(?![\\w#+]|-\\w)"],
["HIPAA", "(?<![\\w.#+-])(?:(?i:HIPAA))(?![\\w#+]|-\\w)"],
["GDPR", "(?<![\\w.#+-])(?:(?i:GDPR))(?![\\w#+]|-\\w)"],
["Cybersecurity", "(?<![\\w.#+-])(?:(?i:Cybersecurity)|(?i:information[\\s-]+security))(?![\\w#+]|-\\w)"],
["CISSP", "(?<![\\w.#+-])(?:(?i:CISSP))(?![\\w#+]|-\\w)"],
["Help desk", "(?<![\\w.#+-])(?:(?i:Help[\\s-]+desk)|(?i:helpdesk)|(?i:service[\\s-]+desk))(?![\\w#+]|-\\w)"],
["Technical support", "(?<![\\w.#+-])(?:(?i:Technical[\\s-]+support)|(?i:desktop[\\s-]+support))(?![\\w#+]|-\\w)"],
["Troubleshooting", "(?<![\\w.#+-])(?:(?i:Troubleshooting))(?![\\w#+]|-\\w)"],
["Technical writing", "(?<![\\w.#+-])(?:(?i:Technical[\\s-]+writing))(?![\\w#+]|-\\w)"],
["Customer service", "(?<![\\w.#+-])(?:(?i:Customer[\\s-]+service))(?![\\w#+]|-\\w)"],
["Data entry", "(?<![\\w.#+-])(?:(?i:Data[\\s-]+entry))(?![\\w#+]|-\\w)"],
["Account management", "(?<![\\w.#+-])(?:(?i:Account[\\s-]+management))(?![\\w#+]|-\\w)"],
["Salesforce CRM", "(?<![\\w.#+-])(?:(?i:Salesforce[\\s-]+CRM)|(?i:crm))(?![\\w#+]|-\\w)"],
["Recruiting", "(?<![\\w.#+-])(?:(?i:Recruiting)|(?i:talent[\\s-]+acquisition))(?![\\w#+]|-\\w)"],
["Payroll", "(?<![\\w.#+-])(?:(?i:Payroll))(?![\\w#+]|-\\w)"],
["Accounts payable", "(?<![\\w.#+-])(?:(?i:Accounts[\\s-]+payable))(?![\\w#+]|-\\w)"],
["Accounts receivable", "(?<![\\w.#+-])(?:(?i:Accounts[\\s-]+receivable))(?![\\w#+]|-\\w)"],
["General ledger", "(?<![\\w.#+-])(?:(?i:General[\\s-]+ledger))(?![\\w#+]|-\\w)"],
["GAAP", "(?<![\\w.#+-])(?:(?i:GAAP))(?![\\w#+]|-\\w)"],
["QuickBooks", "(?<![\\w.#+-])(?:(?i:QuickBooks))(?![\\w#+]|-\\w)"],
["Financial analysis", "(?<![\\w.#+-])(?:(?i:Financial[\\s-]+analysis))(?![\\w#+]|-\\w)"],
["Financial reporting", "(?<![\\w.#+-])(?:(?i:Financial[\\s-]+reporting))(?![\\w#+]|-\\w)"],
["Budgeting", "(?<![\\w.#+-])(?:(?i:Budgeting))(?![\\w#+]|-\\w)"],
["Forecasting", "(?<![\\w.#+-])(?:(?i:Forecasting))(?![\\w#+]|-\\w)"],
["Auditing", "(?<![\\w.#+-])(?:(?i:Auditing))(?![\\w#+]|-\\w)"],
["Tax", "(?<![\\w.#+-])(?:(?i:Tax))(?![\\w#+]|-\\w)"],
["AML", "(?<![\\w.#+-])(?:(?i:AML)|(?i:anti\\-money[\\s-]+laundering))(?![\\w#+]|-\\w)"],
["KYC", "(?<![\\w.#+-])(?:(?i:KYC))(?![\\w#+]|-\\w)"],
["Compliance", "(?<![\\w.#+-])(?:(?i:Compliance))(?![\\w#+]|-\\w)"],
["Procurement", "(?<![\\w.#+-])(?:(?i:Procurement))(?![\\w#+]|-\\w)"],
["Supply chain", "(?<![\\w.#+-])(?:(?i:Supply[\\s-]+chain))(?![\\w#+]|-\\w)"],
["Logistics", "(?<![\\w.#+-])(?:(?i:Logistics))(?![\\w#+]|-\\w)"],
["Inventory management", "(?<![\\w.#+-])(?:(?i:Inventory[\\s-]+management))(?![\\w#+]|-\\w)"],
["Lean", "(?<![\\w.#+-])(?:(?i:Lean))(?![\\w#+]|-\\w)"],
["Six Sigma", "(?<![\\w.#+-])(?:(?i:Six[\\s-]+Sigma))(?![\\w#+]|-\\w)"],
["AutoCAD", "(?<![\\w.#+-])(?:(?i:AutoCAD))(?![\\w#+]|-\\w)"],
["SolidWorks", "(?<![\\w.#+-])(?:(?i:SolidWorks))(?![\\w#+]|-\\w)"],
["Revit", "(?<![\\w.#+-])(?:(?i:Revit))(?![\\w#+]|-\\w)"],
["PLC", "(?<![\\w.#+-])(?:(?i:PLC))(?![\\w#+]|-\\w)"],
["GMP", "(?<![\\w.#+-])(?:(?i:GMP))(?![\\w#+]|-\\w)"],
["Clinical trials", "(?<![\\w.#+-])(?:(?i:Clinical[\\s-]+trials))(?![\\w#+]|-\\w)"],
["EHR", "(?<![\\w.#+-])(?:(?i:EHR)|(?i:emr))(?![\\w#+]|-\\w)"],
["Epic", "(?<![\\w.#+-])(?:(?i:Epic))(?![\\w#+]|-\\w)"]
].map(([name, pattern]) => [name, new RegExp(pattern, "g")]);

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
  return new Set(SKILLS.filter(([, p]) => text.search(p) >= 0).map(([name]) => name));
}

// Like findSkills, but "Spring Boot" counts once, not as "Spring" as well.
function distinctSkills(text) {
  const spans = SKILLS.flatMap(([name, p]) => [...text.matchAll(p)].map(m => [m.index, m.index + m[0].length, name]));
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

function scoreJob(title, description, resume, today = new Date()) {
  const wanted = wantedSkills(title, description), have = findSkills(resume);
  const order = [...wanted.keys()].sort((a, b) => wanted.get(b) - wanted.get(a) || (a < b ? -1 : 1));
  const result = {
    score: null, have: order.filter(n => have.has(n)), missing: order.filter(n => !have.has(n) && wanted.get(n) >= 1),
    nice: order.filter(n => !have.has(n) && wanted.get(n) < 1), parts: [],
    flags: FLAGS.filter(([p]) => p.test(title + "\n" + description)).map(([, label]) => label)
  };
  if (wanted.size < 3) return result;
  const sum = list => list.reduce((a, b) => a + b, 0);
  const skills = sum(result.have.map(n => wanted.get(n))) / sum([...wanted.values()]);
  const parts = [["Skills", 40, skills, `${result.have.length} of ${wanted.size} skills found in your resume`]];
  const need = yearsWanted(description);
  if (need) {
    const got = yearsWorked(resume, today), related = Math.min(1, skills * 2); // years in a different field count for less
    parts.push(["Experience", 30, Math.min(1, got / need) * related, `Asks for ${need}+ years. Your resume shows about ${got}` + (related < 1 ? ", counted for less because few skills match" : "")]);
  }
  const role = new Set(words(title.split(/[|(\[{]| [-–—] /)[0]).filter(w => !NOT_TITLE.has(w) && !/^\d+$/.test(w)));
  if (role.size) {
    const close = Math.max(0, ...resume.split("\n").filter(l => l.length < 120).map(l => { const s = new Set(words(l)); return [...role].filter(w => s.has(w)).length / role.size; }));
    parts.push(["Job title", 15, close, close >= 0.6 ? "Close to a title in your resume" : "Different from the titles in your resume"]);
  }
  const asked = degrees(description);
  if (asked.length) {
    const met = Math.max(0, ...degrees(resume)) >= Math.min(...asked), equal = /\bor equivalent\b|\bequivalent (work |practical )?experience\b/i.test(description);
    parts.push(["Education", 10, met ? 1 : equal ? 0.6 : 0.2, met ? "Meets the degree it asks for" : equal ? "Asks for a degree, or equal experience" : "Asks for a degree not found in your resume"]);
  }
  const clear = [/\S+@\S+\.\w+/, /\b(experience|employment)\b/i, /\bskills\b/i, /\beducation\b/i].filter(p => p.test(resume)).length / 4;
  parts.push(["Easy to read", 5, clear, clear === 1 ? "Software can find your main sections" : "Add clear Skills, Experience and Education headings, and your email"]);
  result.score = Math.round(100 * sum(parts.map(p => p[1] * p[2])) / sum(parts.map(p => p[1])));
  result.parts = parts.map(([name, , value, note]) => ({ name, value: Math.round(value * 100), note }));
  return result;
}

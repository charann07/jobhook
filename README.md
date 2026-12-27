# RoleHook

Hook the role that fits you. A personal project by Charan.

- **Website:** search this week's jobs from staffing agencies and see how well each one matches your resume.
- **Daily search:** `collector/` runs once a day on GitHub Actions and saves what it finds in `jobs.json`.
- **Chrome extension:** `extension/` scores the job you're viewing and fills in the application form. You check it and submit it yourself.

## How jobs are collected

The collector follows each site's robots.txt, stops at any "confirm you're human" check, and skips sites whose terms mention automated tools, personal use only, or rules against linking. It saves facts and a link, not the job description. To remove a site, add its name to `EXCLUDED` in `collector/collect.py`.

## Try the extension

1. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
2. Click **Load unpacked** and choose the `extension` folder.
3. Click the RoleHook icon, open **My details**, and save your details and resume text.
4. Open a job post and click the icon to see the score. On the application form, click **Fill in this page's form**.

## Privacy

On the website, your profile and resume stay in your browser and are never uploaded. In the extension, your details stay in Chrome on your computer. The extension reads a page only when you click its icon. Your details go to a website only when you fill in its form.

The score is an estimate. Employers' systems score differently.

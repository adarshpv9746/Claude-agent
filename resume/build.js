// Renders <folder>/index.html to <folder>/Resume.pdf using the Playwright browser.
// Usage (from the repository root):
//   node resume/build.js                 -> builds resume/ (the template folder)
//   node resumes/<person-slug>           -> builds that person's resume
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const folder = path.resolve(process.argv[2] || __dirname);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + path.join(folder, 'index.html'));
  const out = path.join(folder, 'Resume.pdf');
  await page.pdf({
    path: out,
    format: 'A4',
    preferCSSPageSize: true,
    printBackground: true,
  });
  await browser.close();
  console.log('Wrote', out);
})();

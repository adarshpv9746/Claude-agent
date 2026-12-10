// Rebuilds Adarsh_Resume_2026.pdf from index.html using the Playwright browser.
// Usage: node resume/build.js   (run from the repository root)
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const dir = __dirname;
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + path.join(dir, 'index.html'));
  await page.pdf({
    path: path.join(dir, 'Adarsh_Resume_2026.pdf'),
    format: 'A4',
    preferCSSPageSize: true,
    printBackground: true,
  });
  await browser.close();
  console.log('Wrote', path.join(dir, 'Adarsh_Resume_2026.pdf'));
})();

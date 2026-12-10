---
name: resume-builder
description: Update and rebuild Adarsh's resume (resume/index.html to resume/Adarsh_Resume_2026.pdf). Use when asked to edit the resume, add or remove experience, skills, certificates or bullets, change job titles, or fix resume layout or spacing.
---

# Resume builder

The resume lives in `resume/` on the `resume-builder` branch.

- `resume/index.html` is the editable source (HTML + CSS, A4).
- `resume/build.js` renders it to `resume/Adarsh_Resume_2026.pdf` with Playwright.
- Rebuild with `node resume/build.js` from the repository root.

## Workflow

1. Confirm the branch is `resume-builder` (`git branch --show-current`). Do not commit to other branches.
2. Read `resume/index.html` before editing it.
3. Make the requested change in `index.html` only. Do not edit the PDF directly.
4. Rebuild: `node resume/build.js`.
5. Check the page count: `pdfinfo resume/Adarsh_Resume_2026.pdf | grep Pages`. It must be **1**.
6. Render a preview to look at it, e.g. `pdftoppm -r 80 -png resume/Adarsh_Resume_2026.pdf <scratchpad>/preview`, and view the PNG. Write previews to the scratchpad, not the repo.
7. Commit only the `resume/` folder and push to `origin resume-builder`. Leave unrelated untracked files alone.

## Content rules

- **UST (02/2026 - Present)** is titled **Lead Automation Tester**. Its bullets focus on Playwright (with AI) and Selenium. Keep Playwright MCP, the AI agent bullets, Playwright/Selenium framework bullets, and Copado Robotic Testing (CRT).
- **QBurst Technologies Private Limited (10/2020 - 01/2026)** is titled Senior QA Engineer (Automation + Manual). Its bullets are the general experience and stay unchanged unless the user asks.
- Keep the UST and QBurst entries visually separate (the QBurst job has a top margin).
- Certificates go in the Certificates section. Credly certificates use the Credly link as their subtitle.
- Skill chips all use the same `.chip` style. Do not add a special color for new skills.
- Experience summary wording uses "over N years". Update N when the user says so.
- Do not add anything the user did not state. If a detail is missing (location, issuer, dates), ask or leave it out and say so.

## Layout rules

- One A4 page. If an edit overflows, first reduce spacing that is not needed, then reduce font size by at most 0.3pt. Do not remove content to make it fit unless the user agrees.
- Keep breathing room: section gaps about 14px, job gaps about 12px, heading-to-content gap about 5px. Do not make the page crowded.

## Privacy

The resume contains personal contact details. Do not paste them into external services, search queries, or non-resume outputs. The branch is pushed to GitHub, so only push what the user has asked to publish.

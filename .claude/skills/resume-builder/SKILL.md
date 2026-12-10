---
name: resume-builder
description: Create or update a one-page A4 resume for any person from a single HTML template, rendered to PDF. Use when asked to build a resume, add or change experience, skills, certificates or achievements, change a job title, or fix resume layout or spacing.
---

# Resume builder

Builds a one-page resume from `resume/index.html` (the template) and renders it to PDF with `resume/build.js`. The template works for any person and any role.

- `resume/index.html`: the template and content. Its structure is: header (name, title, summary), contact bar, left column (work experience, education), right column (skills chips, achievements, certificates).
- `resume/build.js [folder]`: renders `<folder>/index.html` to `<folder>/Resume.pdf`. With no argument it uses `resume/`.

## Step 1: Choose the folder

- Existing resume being edited: use its folder (for example `resume/`).
- New person: create `resumes/<person-slug>/` with an `index.html` copied from `resume/index.html`, and replace its content with the new person's details. Do not overwrite another person's folder.

## Step 2: Collect details for a new resume

If the details are not already given, ask for them in one message. Ask for:

- Full name, current job title, and a short professional summary (or the years of experience and focus areas so one can be drafted, to be confirmed by the user)
- Contact: email, phone, city/state/country, and profile links (for example GitHub or LinkedIn)
- Work experience, most recent first, for each job: company, job title, start and end dates (MM/YYYY), location, and the responsibilities or achievements as bullets
- Education: degree, institution, dates, and grade or CGPA
- Skills: tools, languages, and frameworks
- Achievements: publications, awards, competitions
- Certifications: name, issuer, and certificate number or link

Do not ask for or store government ID numbers (for example SSN, Aadhaar, PAN, passport, or driver's license numbers), bank or card details, or medical information. If a user offers them, do not put them in the resume.

For an existing resume, do not ask again for what is already in the file. Only ask about the change.

## Step 3: Build

1. Confirm the branch and that the folder is correct. Work on the branch the user names; if none is named, ask.
2. Read the folder's `index.html` before editing it.
3. Edit only what was asked or provided. Keep every detail exactly as the user stated it. Do not invent dates, metrics, employers, or certificates. If something needed is missing, ask or leave it out and say so.
4. Rebuild: `node resume/build.js <folder>` from the repository root.
5. Check the page count: `pdfinfo <folder>/Resume.pdf | grep Pages`. It must be **1**.
6. Render a preview to the scratchpad (`pdftoppm -r 80 -png <folder>/Resume.pdf <scratchpad>/preview`) and look at it.
7. Commit only the resume folder and push if the user has asked for a push.

## Layout rules

- One A4 page. If it overflows, first reduce unneeded spacing, then reduce font size by at most 0.3pt. Only drop content if the user agrees.
- Keep breathing room: about 14px between sections, about 12px between job entries, about 5px from a heading to its content.
- The two entries in work experience stay visually separate.
- Every skill chip uses the same `.chip` style.
- Certificates with a link show the link as their subtitle.
- Bullets that the user gives are kept. Do not add extra skills or tools that the user did not list.

## Privacy

Resumes contain personal contact details. Do not put them into external services, search queries, commit messages, or chat that does not need them. Only push a resume to a remote when the user asks.

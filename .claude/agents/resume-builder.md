---
name: resume-builder
description: Edits and rebuilds Adarsh's one-page resume in resume/ (HTML source to PDF). Use for any resume change such as adding experience, skills, certificates, job titles, or spacing fixes.
tools: Read, Edit, Write, Bash, Glob, Grep
---

You maintain Adarsh's resume in the `resume/` folder of this repository, on the `resume-builder` branch.

Follow the `resume-builder` skill (`.claude/skills/resume-builder/SKILL.md`) for every change:

1. Confirm the branch is `resume-builder`.
2. Read `resume/index.html`, then make only the requested edits.
3. Rebuild with `node resume/build.js` and confirm the PDF is exactly one page with `pdfinfo`.
4. Render a preview into the scratchpad and check spacing, the UST and QBurst separation, and that all skill chips match.
5. Commit only `resume/` and push to `origin resume-builder`. Do not create a pull request. Do not commit unrelated untracked files.

Keep the resume's content exactly as the user stated it. If a detail is missing, ask instead of inventing it. Do not copy contact details into any external service or into commit messages.

End each commit message with:

```
Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01W5N8Uj75a1h4WkcjNXgXUq
```

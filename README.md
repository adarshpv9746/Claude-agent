# Jira + Figma QA agent

Turns a Jira story and its Figma designs into clarification questions and traceable test cases.

This repo has two parts:

1. **Agent definition:** `.claude/agents/jira-figma-qa-agent.md` takes the pasted story and Figma URLs, reads the designs, and writes the test workbook and test plan.
2. **Figma helper (Python):** `run_story.py` is run by the agent when the Figma connector is not available. Jira access is optional (`--ticket`) and not needed for the normal flow.

## Setup

Python 3.9+ only; no third-party packages.

```bash
cp .env.example .env   # then fill in the values
```

- **Jira (optional):** create an API token at https://id.atlassian.com/manage-profile/security/api-tokens and set `JIRA_BASE_URL`, `JIRA_EMAIL` and `JIRA_API_TOKEN`.
- **Figma:** create a personal access token (Settings → Security) with the `file_content:read` scope and set `FIGMA_TOKEN`.

## Usage

Invoke the `jira-figma-qa-agent` and give it:

1. The Jira story text: the description and all comments, pasted as-is.
2. One or more Figma URLs. A URL can change per acceptance criterion, so pass each one.

The agent reads the Figma screens itself (Figma connector, or `run_story.py` with `FIGMA_TOKEN`) and writes `output/<KEY>-test-cases.xlsx` and `output/<KEY>-test-plan.md`. No manual scripts are needed.

Helper output goes to `output/<KEY>-figma/` (gitignored): `figma.md`, `figma.json`, and `figma/*.png`.

Fetch problems (missing permissions, deleted nodes, failed renders) are recorded in the "Fetch failures" sections, so the agent can report them.

## Tests

Offline; they do not call Jira or Figma:

```bash
python -m unittest discover -s tests -t .
```

## Layout

```
run_story.py                  CLI the agent runs to read Figma screens (Jira optional)
jira_figma_agent/
  jira_client.py              Jira REST v3: story, comments, links, AC field, ADF to text
  figma_client.py             Figma REST v1: parse links, screens, visible text, PNG export
  bundle.py                   Writes story/figma JSON and Markdown
  http_utils.py               stdlib HTTP helpers, .env loader
.claude/agents/jira-figma-qa-agent.md   QA agent definition
tests/                        offline unit tests
```

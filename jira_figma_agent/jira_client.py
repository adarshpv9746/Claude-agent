"""Jira Cloud access: fetch a story's description, acceptance criteria, comments and links.

Authentication uses an Atlassian API token (Basic auth with your account email):
    JIRA_BASE_URL   e.g. https://your-company.atlassian.net
    JIRA_EMAIL      the email of the Atlassian account that owns the token
    JIRA_API_TOKEN  https://id.atlassian.com/manage-profile/security/api-tokens
Optional:
    JIRA_AC_FIELD   custom field id for "Acceptance Criteria" (auto-detected if unset)
"""

from __future__ import annotations

import base64
import os
import re
from dataclasses import asdict, dataclass, field
from typing import Any
from urllib.parse import parse_qs, urlparse

from .http_utils import ApiError, get_json

ISSUE_KEY_RE = re.compile(r"\b([A-Z][A-Z0-9]+-\d+)\b")
FIGMA_URL_RE = re.compile(r"https?://(?:www\.)?figma\.com/[^\s<>\"')\]]+")


@dataclass
class JiraRef:
    base_url: str | None  # None when only a bare key was given
    key: str


def parse_jira_ref(value: str) -> JiraRef:
    """Accept a bare key (PROJ-123) or a Jira issue URL and return (base_url, key)."""
    value = value.strip()
    if "://" not in value:
        if not ISSUE_KEY_RE.fullmatch(value):
            raise ValueError(f"Not a Jira issue key or URL: {value!r}")
        return JiraRef(None, value)

    parsed = urlparse(value)
    base = f"{parsed.scheme}://{parsed.netloc}"
    query = parse_qs(parsed.query)
    # Order matters: /browse/KEY is the canonical form; selectedIssue=KEY appears on board URLs.
    sources = [parsed.path, *query.get("selectedIssue", []), *query.get("issueKey", [])]
    for source in sources:
        match = ISSUE_KEY_RE.search(source)
        if match:
            return JiraRef(base, match.group(1))
    raise ValueError(f"No issue key found in Jira URL: {value!r}")


def adf_to_text(node: Any) -> str:
    """Convert Jira Atlassian Document Format (ADF) JSON to readable plain text/Markdown."""
    if node is None:
        return ""
    if isinstance(node, str):  # API v2 style plain text
        return node
    if isinstance(node, list):
        return "".join(adf_to_text(child) for child in node)
    if not isinstance(node, dict):
        return ""

    kind = node.get("type")
    attrs = node.get("attrs") or {}
    content = node.get("content", [])

    if kind == "text":
        text = node.get("text", "")
        for mark in node.get("marks", []):
            if mark.get("type") == "link":
                href = (mark.get("attrs") or {}).get("href", "")
                if href:
                    text = f"{text} ({href})"
        return text
    if kind == "hardBreak":
        return "\n"
    if kind in ("inlineCard", "blockCard", "embedCard"):
        return f"{attrs.get('url', '')}\n"
    if kind == "media":
        return f"[media: {attrs.get('alt') or attrs.get('id', 'attachment')}]\n"

    inner = adf_to_text(content)
    if kind == "heading":
        return f"{'#' * int(attrs.get('level', 3))} {inner.strip()}\n"
    if kind in ("paragraph", "bulletList", "orderedList", "table"):
        return inner.rstrip("\n") + "\n"
    if kind == "listItem":
        body = inner.strip().replace("\n", "\n  ")
        return f"- {body}\n"
    if kind == "tableRow":
        cells = [adf_to_text(cell).strip().replace("\n", " ") for cell in content]
        return " | ".join(cells) + "\n"
    if kind == "codeBlock":
        return f"```\n{inner.rstrip()}\n```\n"
    if kind == "blockquote":
        return "\n".join(f"> {line}" for line in inner.strip().splitlines()) + "\n"
    if kind == "rule":
        return "---\n"
    return inner


def _clean(text: str) -> str:
    return re.sub(r"\n{3,}", "\n\n", text).strip()


@dataclass
class JiraStory:
    key: str
    url: str
    summary: str | None = None
    issue_type: str | None = None
    status: str | None = None
    priority: str | None = None
    labels: list[str] = field(default_factory=list)
    fix_versions: list[str] = field(default_factory=list)
    components: list[str] = field(default_factory=list)
    parent: str | None = None
    description: str = ""
    acceptance_criteria_field: str | None = None
    acceptance_criteria: str | None = None
    linked_issues: list[dict] = field(default_factory=list)
    attachments: list[dict] = field(default_factory=list)
    remote_links: list[dict] = field(default_factory=list)
    comments: list[dict] = field(default_factory=list)
    figma_links: list[str] = field(default_factory=list)
    fetch_failures: list[str] = field(default_factory=list)

    def to_dict(self) -> dict:
        return asdict(self)


class JiraClient:
    def __init__(self, base_url: str, email: str, api_token: str):
        self.base_url = base_url.rstrip("/")
        credentials = base64.b64encode(f"{email}:{api_token}".encode()).decode()
        self._headers = {"Authorization": f"Basic {credentials}"}

    @classmethod
    def from_env(cls, base_url: str | None = None) -> "JiraClient":
        base_url = base_url or os.environ.get("JIRA_BASE_URL")
        email = os.environ.get("JIRA_EMAIL")
        token = os.environ.get("JIRA_API_TOKEN")
        missing = [name for name, value in [
            ("JIRA_BASE_URL", base_url), ("JIRA_EMAIL", email), ("JIRA_API_TOKEN", token)
        ] if not value]
        if missing:
            raise ApiError("Missing Jira settings: " + ", ".join(missing))
        return cls(base_url, email, token)

    def _get(self, path: str, params: dict | None = None):
        return get_json(f"{self.base_url}{path}", headers=self._headers, params=params)

    def _acceptance_criteria_field(self) -> str | None:
        if os.environ.get("JIRA_AC_FIELD"):
            return os.environ["JIRA_AC_FIELD"]
        for candidate in self._get("/rest/api/3/field"):
            if "acceptance criteria" in (candidate.get("name") or "").lower():
                return candidate["id"]
        return None

    def _all_comments(self, key: str) -> list[dict]:
        collected: list[dict] = []
        start = 0
        while True:
            page = self._get(f"/rest/api/3/issue/{key}/comment",
                             {"startAt": start, "maxResults": 100, "orderBy": "created"})
            batch = page.get("comments", [])
            collected.extend(batch)
            start += len(batch)
            if not batch or start >= page.get("total", 0):
                break
        return [{
            "id": c.get("id"),
            "author": (c.get("author") or {}).get("displayName"),
            "created": c.get("created"),
            "updated": c.get("updated"),
            "body": _clean(adf_to_text(c.get("body"))),
        } for c in collected]

    def fetch_story(self, key: str, base_url: str | None = None) -> JiraStory:
        """Fetch one issue with description, acceptance criteria, comments and links."""
        story_url = f"{self.base_url}/browse/{key}"
        story = JiraStory(key=key, url=story_url)

        ac_field = None
        try:
            ac_field = self._acceptance_criteria_field()
        except ApiError as exc:
            story.fetch_failures.append(f"Could not look up custom fields: {exc}")
        story.acceptance_criteria_field = ac_field

        fields = ["summary", "description", "issuetype", "priority", "status", "labels",
                  "fixVersions", "components", "parent", "issuelinks", "attachment"]
        if ac_field:
            fields.append(ac_field)
        issue = self._get(f"/rest/api/3/issue/{key}", {"fields": ",".join(fields)})
        f = issue.get("fields", {})

        story.summary = f.get("summary")
        story.issue_type = (f.get("issuetype") or {}).get("name")
        story.status = (f.get("status") or {}).get("name")
        story.priority = (f.get("priority") or {}).get("name")
        story.labels = f.get("labels") or []
        story.fix_versions = [v.get("name") for v in f.get("fixVersions") or []]
        story.components = [c.get("name") for c in f.get("components") or []]
        story.parent = (f.get("parent") or {}).get("key")
        story.description = _clean(adf_to_text(f.get("description")))
        if ac_field and f.get(ac_field):
            story.acceptance_criteria = _clean(adf_to_text(f[ac_field]))

        for link in f.get("issuelinks") or []:
            if "outwardIssue" in link:
                relation, other = link["type"].get("outward"), link["outwardIssue"]
            else:
                relation, other = link["type"].get("inward"), link.get("inwardIssue", {})
            story.linked_issues.append({
                "relation": relation,
                "key": other.get("key"),
                "summary": (other.get("fields") or {}).get("summary"),
                "status": ((other.get("fields") or {}).get("status") or {}).get("name"),
            })

        story.attachments = [{
            "filename": a.get("filename"), "mimeType": a.get("mimeType"),
            "size": a.get("size"), "created": a.get("created"),
        } for a in f.get("attachment") or []]

        try:
            story.comments = self._all_comments(key)
        except ApiError as exc:
            story.fetch_failures.append(f"Could not read comments: {exc}")

        try:
            story.remote_links = [{
                "title": (r.get("object") or {}).get("title"),
                "url": (r.get("object") or {}).get("url"),
            } for r in self._get(f"/rest/api/3/issue/{key}/remotelink")]
        except ApiError as exc:
            story.fetch_failures.append(f"Could not read remote links: {exc}")

        # Figma links can live in the description, AC, comments or remote links.
        haystack = "\n".join([story.description, story.acceptance_criteria or "",
                              *(c["body"] for c in story.comments),
                              *(r["url"] or "" for r in story.remote_links)])
        seen: list[str] = []
        for url in FIGMA_URL_RE.findall(haystack):
            url = url.rstrip(".,;")
            if url not in seen:
                seen.append(url)
        story.figma_links = seen
        return story

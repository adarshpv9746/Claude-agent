"""Write the story (optional) and design data to a folder the jira-figma-qa-agent can read."""

from __future__ import annotations

import json
import os
from typing import Any

from .jira_client import JiraStory


def _bullets(items: list[str], empty: str = "_None_") -> str:
    return "\n".join(f"- {item}" for item in items) if items else empty


def render_story_markdown(story: JiraStory) -> str:
    lines = [
        f"# {story.key}: {story.summary or '(no summary)'}",
        "",
        f"- URL: {story.url}",
        f"- Type: {story.issue_type or '-'} | Status: {story.status or '-'} | Priority: {story.priority or '-'}",
        f"- Labels: {', '.join(story.labels) or '-'}",
        f"- Fix versions: {', '.join(story.fix_versions) or '-'}",
        f"- Components: {', '.join(story.components) or '-'}",
        f"- Parent: {story.parent or '-'}",
        "",
        "## Description",
        "",
        story.description or "_Empty_",
        "",
        "## Acceptance criteria",
        "",
    ]
    if story.acceptance_criteria:
        lines += [f"(from custom field `{story.acceptance_criteria_field}`)", "", story.acceptance_criteria]
    else:
        lines.append("_No separate acceptance criteria field. Check the description above._")

    lines += ["", "## Linked issues", ""]
    lines.append(_bullets([
        f"{l['relation']}: {l['key']} - {l['summary']} [{l['status']}]" for l in story.linked_issues
    ]))

    lines += ["", "## Comments (chronological)", ""]
    if story.comments:
        for c in story.comments:
            lines += [f"### {c['created']} - {c['author'] or 'unknown'}", "", c["body"] or "_Empty_", ""]
    else:
        lines.append("_No comments_")

    lines += ["", "## Figma links found", "", _bullets(story.figma_links), ""]
    lines += ["## Remote links", "", _bullets([f"{r['title']}: {r['url']}" for r in story.remote_links]), ""]
    lines += ["## Attachments", "", _bullets([
        f"{a['filename']} ({a['mimeType']}, {a['size']} bytes)" for a in story.attachments
    ]), ""]

    if story.fetch_failures:
        lines += ["## Fetch failures", "", _bullets(story.fetch_failures), ""]
    return "\n".join(lines)


def render_figma_markdown(figma: dict[str, Any]) -> str:
    lines = [
        f"# Figma: {figma.get('file_name') or figma.get('file_key') or 'unavailable'}",
        "",
        f"Source: {figma['source_url']}  ",
        f"Screens: {figma['screen_count']}",
        "",
    ]
    for screen in figma["screens"]:
        lines += [f"## {screen['name']}", "", f"- Node: `{screen['id']}` ({screen['type']})"]
        if screen.get("image_file"):
            lines.append(f"- Image: `{screen['image_file']}`")
        if screen.get("navigates_to"):
            lines.append(f"- Prototype navigates to: {', '.join(screen['navigates_to'])}")
        if screen.get("components"):
            lines.append(f"- Components: {', '.join(screen['components'])}")
        lines += ["", "Visible text, in layer order:", ""]
        lines += [f'- "{t}"' for t in screen["texts"]] or ["_No text layers_"]
        lines.append("")
    if figma.get("fetch_failures"):
        lines += ["## Fetch failures", "", _bullets(figma["fetch_failures"]), ""]
    return "\n".join(lines)


def write_bundle(out_dir: str, story: JiraStory | None, figma_results: list[dict[str, Any]]) -> dict[str, str]:
    """Write figma.json/.md, plus story.json/.md when a Jira story was fetched."""
    os.makedirs(out_dir, exist_ok=True)
    paths: dict[str, str] = {}
    if story is not None:
        paths["story_json"] = os.path.join(out_dir, "story.json")
        paths["story_md"] = os.path.join(out_dir, "story.md")
        with open(paths["story_json"], "w", encoding="utf-8") as f:
            json.dump(story.to_dict(), f, indent=2, ensure_ascii=False)
        with open(paths["story_md"], "w", encoding="utf-8") as f:
            f.write(render_story_markdown(story))

    paths["figma_json"] = os.path.join(out_dir, "figma.json")
    paths["figma_md"] = os.path.join(out_dir, "figma.md")
    with open(paths["figma_json"], "w", encoding="utf-8") as f:
        json.dump(figma_results, f, indent=2, ensure_ascii=False)
    with open(paths["figma_md"], "w", encoding="utf-8") as f:
        f.write("\n\n---\n\n".join(render_figma_markdown(r) for r in figma_results) or "_No Figma links_")
    return paths

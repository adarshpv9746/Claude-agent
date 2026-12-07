#!/usr/bin/env python3
"""Helper the jira-figma-qa-agent runs itself to read Figma screens (and optionally Jira).

The normal flow does not need Jira access: the user pastes the story text into the
agent request. This script is used by the agent when the Figma connector is not available.

Examples (run by the agent from the project root):
    python3 run_story.py --figma-url "https://www.figma.com/design/AbC123/Checkout?node-id=1-2" \\
        --figma-url "https://www.figma.com/design/AbC123/Checkout?node-id=3-4" \\
        --out-dir output/PROJ-123-figma --export-images

Optional Jira fetch (only if JIRA_* settings exist and a key is needed):
    python3 run_story.py --ticket PROJ-123

Output: <out-dir>/figma.json, figma.md and figma/*.png (with --export-images);
with a Jira source also story.json and story.md.
"""

from __future__ import annotations

import argparse
import os
import sys

from jira_figma_agent import (
    ApiError, FigmaClient, JiraClient, fetch_figma_screens, load_dotenv,
    parse_figma_url, parse_jira_ref,
)
from jira_figma_agent.bundle import write_bundle


def main(argv: list[str] | None = None) -> int:
    load_dotenv()
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    source = parser.add_mutually_exclusive_group()
    source.add_argument("--jira-url", help="Optional Jira issue URL to fetch the story from")
    source.add_argument("--ticket", help="Optional Jira issue key (needs JIRA_BASE_URL)")
    parser.add_argument("--figma-url", action="append", default=[],
                        help="Figma file or frame link. Repeat for several.")
    parser.add_argument("--export-images", action="store_true", help="Also download a PNG of each screen.")
    parser.add_argument("--out-dir", help="Output folder (default: output/<KEY> or output/figma)")
    args = parser.parse_args(argv)

    if not (args.jira_url or args.ticket or args.figma_url):
        parser.error("give --figma-url, and/or --jira-url / --ticket")

    story = None
    if args.jira_url or args.ticket:
        try:
            ref = parse_jira_ref(args.jira_url or args.ticket)
            story = JiraClient.from_env(ref.base_url).fetch_story(ref.key)
        except (ApiError, ValueError) as exc:
            print(f"Jira: {exc}", file=sys.stderr)
            return 1
        print(f"Jira {story.key}: {story.summary!r} | {len(story.comments)} comments | "
              f"{len(story.figma_links)} Figma link(s) in the story")
        for failure in story.fetch_failures:
            print(f"  warning: {failure}", file=sys.stderr)

    figma_urls = list(dict.fromkeys([*args.figma_url, *(story.figma_links if story else [])]))
    out_dir = args.out_dir or os.path.join("output", story.key if story else "figma")
    os.makedirs(out_dir, exist_ok=True)

    figma_results: list[dict] = []
    if figma_urls:
        try:
            figma = FigmaClient.from_env()
        except ApiError as exc:
            print(f"Figma: {exc}", file=sys.stderr)
            figma = None
        for url in figma_urls:
            if figma is None:
                figma_results.append({"source_url": url, "screen_count": 0, "screens": [],
                                      "fetch_failures": ["FIGMA_TOKEN not set; Figma not read"]})
                continue
            try:
                result = fetch_figma_screens(figma, parse_figma_url(url), out_dir, args.export_images)
            except (ApiError, ValueError) as exc:
                result = {"source_url": url, "screen_count": 0, "screens": [], "fetch_failures": [str(exc)]}
            figma_results.append(result)
            print(f"Figma {url}: {result['screen_count']} screen(s), "
                  f"{len(result['fetch_failures'])} failure(s)")
    else:
        print("No Figma links to read.")

    paths = write_bundle(out_dir, story, figma_results)
    print(f"\nWritten to {os.path.abspath(out_dir)}")
    for label, path in paths.items():
        print(f"  {label}: {path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

"""Figma access: fetch the screens (frames) behind a Figma link, their visible copy and optional PNG exports.

Authentication uses a Figma personal access token with the file_content:read scope:
    FIGMA_TOKEN   https://www.figma.com/developers/api#access-tokens
"""

from __future__ import annotations

import os
import re
from dataclasses import dataclass
from typing import Any
from urllib.parse import parse_qs, urlparse

from .http_utils import ApiError, download, get_json

FIGMA_API = "https://api.figma.com/v1"
_URL_KINDS = {"design", "file", "proto", "board", "make"}
SCREEN_TYPES = {"FRAME", "INSTANCE", "COMPONENT", "COMPONENT_SET", "SECTION"}
CONTAINER_TYPES = {"CANVAS", "SECTION"}  # pages and sections hold screens
_CHUNK = 50


@dataclass
class FigmaRef:
    file_key: str
    node_ids: list[str]
    url: str


def parse_figma_url(url: str) -> FigmaRef:
    """Parse https://www.figma.com/design/<KEY>/<name>?node-id=1-2 into a file key and node ids."""
    url = url.strip()
    parsed = urlparse(url)
    host = parsed.netloc.lower().removeprefix("www.")
    if host != "figma.com":
        raise ValueError(f"Not a Figma URL: {url!r}")
    parts = [p for p in parsed.path.split("/") if p]
    if len(parts) < 2 or parts[0] not in _URL_KINDS:
        raise ValueError(f"Could not find a Figma file key in: {url!r}")
    raw_node = parse_qs(parsed.query).get("node-id", [""])[0]
    # URLs use "1-2"; the REST API uses "1:2".
    node_ids = [n.strip().replace("-", ":") for n in raw_node.split(",") if n.strip()]
    return FigmaRef(file_key=parts[1], node_ids=node_ids, url=url)


def _safe_name(text: str) -> str:
    return re.sub(r"[^A-Za-z0-9._-]+", "_", text).strip("_")[:120] or "screen"


def summarize_screen(node: dict[str, Any]) -> dict[str, Any]:
    """Collect the screen's visible copy, component names and prototype destinations."""
    texts: list[str] = []
    components: list[str] = []
    destinations: list[str] = []

    def walk(n: dict[str, Any]) -> None:
        if n.get("visible") is False:
            return
        kind = n.get("type")
        if kind == "TEXT":
            chars = (n.get("characters") or "").strip()
            if chars:
                texts.append(chars)
        elif kind in ("INSTANCE", "COMPONENT"):
            components.append(n.get("name", ""))
        for reaction in n.get("reactions") or []:
            destination = (reaction.get("action") or {}).get("destinationId")
            if destination:
                destinations.append(destination)
        for child in n.get("children") or []:
            walk(child)

    walk(node)
    return {
        "id": node.get("id"),
        "name": node.get("name"),
        "type": node.get("type"),
        "texts": list(dict.fromkeys(texts)),  # keep order, drop exact repeats
        "components": sorted(set(c for c in components if c)),
        "navigates_to_ids": list(dict.fromkeys(destinations)),
        "image_file": None,
    }


class FigmaClient:
    def __init__(self, token: str):
        self._headers = {"X-Figma-Token": token}

    @classmethod
    def from_env(cls) -> "FigmaClient":
        token = os.environ.get("FIGMA_TOKEN")
        if not token:
            raise ApiError("Missing Figma setting: FIGMA_TOKEN")
        return cls(token)

    def _get(self, path: str, params: dict | None = None):
        return get_json(f"{FIGMA_API}{path}", headers=self._headers, params=params)

    def get_file_meta(self, file_key: str) -> dict:
        """File name plus pages and their top-level frames (depth 2, no text)."""
        return self._get(f"/files/{file_key}", {"depth": 2})

    def get_nodes(self, file_key: str, node_ids: list[str]) -> dict[str, dict]:
        """Full node trees for the given ids, keyed by node id."""
        nodes: dict[str, dict] = {}
        for start in range(0, len(node_ids), _CHUNK):
            chunk = node_ids[start:start + _CHUNK]
            data = self._get(f"/files/{file_key}/nodes", {"ids": ",".join(chunk)})
            for node_id, entry in (data.get("nodes") or {}).items():
                nodes[node_id] = (entry or {}).get("document")
        return nodes

    def get_image_urls(self, file_key: str, node_ids: list[str],
                       fmt: str = "png", scale: int = 2) -> dict[str, str | None]:
        urls: dict[str, str | None] = {}
        for start in range(0, len(node_ids), _CHUNK):
            chunk = node_ids[start:start + _CHUNK]
            data = self._get(f"/images/{file_key}",
                             {"ids": ",".join(chunk), "format": fmt, "scale": scale})
            urls.update(data.get("images") or {})
        return urls


def _top_level_screen_ids(meta: dict) -> list[str]:
    ids: list[str] = []
    for page in (meta.get("document") or {}).get("children", []):
        for child in page.get("children", []):
            if child.get("type") in SCREEN_TYPES:
                ids.append(child["id"])
    return ids


def fetch_figma_screens(client: FigmaClient, ref: FigmaRef, out_dir: str | None = None,
                        export_images: bool = False) -> dict[str, Any]:
    """Return every screen behind a Figma link, with visible text and optional PNGs.

    - Node link (node-id present): that frame, or every screen inside that page/section.
    - File link (no node-id): every top-level frame in the file.
    """
    failures: list[str] = []
    meta = client.get_file_meta(ref.file_key)

    if ref.node_ids:
        target_ids = ref.node_ids
    else:
        target_ids = _top_level_screen_ids(meta)

    # get_nodes returns full subtrees, so a page/section link already contains its screens.
    nodes = client.get_nodes(ref.file_key, target_ids)

    screen_nodes: list[dict] = []
    for node_id in target_ids:
        node = nodes.get(node_id)
        if not node:
            failures.append(f"Figma node {node_id} was not returned (deleted, or no access)")
        elif node.get("type") in CONTAINER_TYPES:
            children = [c for c in node.get("children", []) if c.get("type") in SCREEN_TYPES]
            if not children:
                failures.append(f"Figma container {node.get('name')!r} holds no frames")
            screen_nodes.extend(children)
        else:
            screen_nodes.append(node)

    screens = [summarize_screen(node) for node in screen_nodes]

    if export_images and screens:
        if out_dir is None:
            raise ValueError("out_dir is required when export_images is True")
        image_dir = os.path.join(out_dir, "figma")
        os.makedirs(image_dir, exist_ok=True)
        urls = client.get_image_urls(ref.file_key, [s["id"] for s in screens])
        for screen in screens:
            url = urls.get(screen["id"])
            if not url:
                failures.append(f"No image rendered for screen {screen['name']!r} ({screen['id']})")
                continue
            filename = f"{_safe_name(screen['name'] or '')}_{_safe_name(screen['id'])}.png"
            download(url, os.path.join(image_dir, filename))
            screen["image_file"] = os.path.join("figma", filename)

    names = {s["id"]: s["name"] for s in screens}
    for screen in screens:
        screen["navigates_to"] = [names.get(i, i) for i in screen.pop("navigates_to_ids")]

    return {
        "file_key": ref.file_key,
        "file_name": meta.get("name"),
        "source_url": ref.url,
        "screen_count": len(screens),
        "screens": screens,
        "fetch_failures": failures,
    }

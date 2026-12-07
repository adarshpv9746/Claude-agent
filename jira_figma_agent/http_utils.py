"""Standard-library HTTP helpers and .env loading. No third-party dependencies."""

from __future__ import annotations

import json
import os
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


class ApiError(RuntimeError):
    """Raised when a remote call fails. Messages never include credentials."""


def load_dotenv(path: str = ".env") -> None:
    """Load KEY=VALUE pairs from a .env file into os.environ (existing vars win)."""
    if not os.path.exists(path):
        return
    with open(path, encoding="utf-8") as handle:
        for raw in handle:
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            value = value.strip().strip('"').strip("'")
            os.environ.setdefault(key.strip(), value)


def _without_query(url: str) -> str:
    return url.split("?", 1)[0]


def get_json(url: str, headers: dict | None = None, params: dict | None = None,
             timeout: int = 30):
    """GET a URL and decode the JSON body. Raises ApiError on any failure."""
    if params:
        url = f"{url}?{urlencode(params)}"
    request = Request(url, headers={"Accept": "application/json", **(headers or {})})
    try:
        with urlopen(request, timeout=timeout) as response:
            return json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        body = exc.read().decode("utf-8", "replace")[:300]
        raise ApiError(f"HTTP {exc.code} from {_without_query(url)}: {body}") from None
    except URLError as exc:
        raise ApiError(f"Network error reaching {_without_query(url)}: {exc.reason}") from None


def download(url: str, dest_path: str, timeout: int = 60) -> None:
    """Download a (pre-signed) URL to a local file. Do not send auth headers here."""
    with urlopen(Request(url), timeout=timeout) as response:
        data = response.read()
    with open(dest_path, "wb") as handle:
        handle.write(data)

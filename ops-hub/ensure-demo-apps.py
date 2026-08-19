#!/usr/bin/env python3
"""Start (or reuse) OpsHub floor-demo static servers.

Vite is not used here — it hangs too often. Serve built dist/ / static roots.
"""

from __future__ import annotations

import argparse
import json
import sys
import webbrowser
from pathlib import Path

LAUNCHER = Path(__file__).resolve().parents[3]
if str(LAUNCHER / "scripts" / "lib") not in sys.path:
    sys.path.insert(0, str(LAUNCHER / "scripts" / "lib"))

from local_app_serve import (  # noqa: E402
    FLOOR_BIND,
    cache_dir_for,
    ensure_static,
    expand_project,
    lan_ipv4,
    lan_manifest_payload,
    lan_url,
    write_lan_json,
)

OPS_HUB = Path(__file__).resolve().parent
try:
    from studio_roots import projects_root
    PROJECTS = projects_root()
except Exception:
    PROJECTS = Path.home() / "ChantzMedia" / "ChantzMediaProjects"

DEMO_APPS = (
    {
        "id": "opshub-floor",
        "label": "OpsHub floor map",
        "port": 8770,
        "dir": OPS_HUB,
    },
    {
        "id": "timetrack",
        "label": "TimeTrack",
        "port": 8771,
        "dir": PROJECTS / "TimeTrack",
    },
    {
        "id": "5s-anchor",
        "label": "5S Anchor",
        "port": 5175,
        "dir": PROJECTS / "5SAnchor" / "dist",
        "project": PROJECTS / "5SAnchor",
    },
    {
        "id": "moms-app",
        "label": "M.O.M.'s App",
        "port": 5176,
        "dir": PROJECTS / "MomsApp" / "dist",
        "project": PROJECTS / "MomsApp",
    },
    {
        "id": "ftq-app",
        "label": "FTQ",
        "port": 5177,
        "dir": PROJECTS / "FtqApp" / "dist",
        "project": PROJECTS / "FtqApp",
    },
)

REQUIRED_FILE = OPS_HUB / "REQUIRED.txt"


def load_required_map(path: Path = REQUIRED_FILE) -> dict[str, list[str]]:
    """Parse REQUIRED.txt → {app_id: [relative paths]}."""
    out: dict[str, list[str]] = {}
    if not path.is_file():
        return out
    current: str | None = None
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.split("#", 1)[0].rstrip()
        if not line.strip():
            continue
        if line.endswith(":") and not line[:1].isspace():
            current = line[:-1].strip()
            out[current] = []
            continue
        if current and line[:1].isspace():
            rel = line.strip()
            if rel:
                out[current].append(rel)
    return out


def _serve_dir(spec: dict) -> Path:
    d = Path(spec["dir"])
    if (d / "index.html").is_file():
        return d
    project = spec.get("project")
    if project:
        p = Path(project)
        if (p / "dist" / "index.html").is_file():
            return p / "dist"
        if (p / "index.html").is_file():
            return p
    return d


def ensure_one(spec: dict, required_map: dict[str, list[str]] | None = None) -> dict:
    directory = _serve_dir(spec)
    log = OPS_HUB / f".opshub-tool-{spec['id']}-ensure.log"
    req = (required_map or load_required_map()).get(spec["id"]) or None
    return ensure_static(
        port=int(spec["port"]),
        directory=directory,
        bind=FLOOR_BIND,
        log_path=log,
        label=spec["label"],
        required=req,
    )


def write_lan_manifest() -> dict:
    """Phone Field tab fetches /lan.json (written into ops-hub + serve cache)."""
    payload = lan_manifest_payload()
    dests = [OPS_HUB / "lan.json"]
    try:
        dests.append(cache_dir_for(8770, "OpsHub floor map") / "lan.json")
    except Exception:
        pass
    for path in dests:
        try:
            write_lan_json(path, payload)
        except OSError:
            pass
    return payload


def ensure_all(only: str | None = None) -> list[dict]:
    required_map = load_required_map()
    results = []
    for spec in DEMO_APPS:
        if only and spec["id"] != only:
            continue
        results.append(ensure_one(spec, required_map))
    return results


def main() -> int:
    parser = argparse.ArgumentParser(description="Ensure OpsHub demo static servers")
    parser.add_argument("--only", help="App id: ftq-app, moms-app, 5s-anchor, timetrack, opshub-floor")
    parser.add_argument("--open", action="store_true", help="Open the primary URL in the browser")
    parser.add_argument("--open-url", default="", help="Override URL to open")
    args = parser.parse_args()

    lan_manifest = write_lan_manifest()
    results = ensure_all(args.only)
    write_lan_manifest()
    lan = lan_manifest.get("lanIp") or lan_ipv4()
    floor_lan = lan_url(8770) if lan else None
    print(
        json.dumps(
            {
                "ok": all(r.get("ok") for r in results),
                "bind": FLOOR_BIND,
                "lanIp": lan,
                "floorLanUrl": floor_lan,
                "results": results,
            },
            indent=2,
        )
    )
    if floor_lan:
        print(f"\nFloor LAN: {floor_lan}", file=sys.stderr)
        print("Phone: same Wi-Fi → Safari → that URL (never :8768).", file=sys.stderr)
    elif FLOOR_BIND in ("0.0.0.0", "::", "*"):
        print(
            "\nFloor bound on all interfaces; no LAN IPv4 found (check Wi-Fi / en0).",
            file=sys.stderr,
        )
    if not results:
        print("No matching demo app.", file=sys.stderr)
        return 2
    failed = [r for r in results if not r.get("ok")]
    if failed:
        for r in failed:
            print(r.get("error") or r, file=sys.stderr)
        # Do not open a failed / skeleton surface
    if args.open:
        url = args.open_url.strip()
        if not url:
            if args.only:
                url = next((r["url"] for r in results if r.get("ok") and r.get("url")), "")
            else:
                url = ""
                for spec, r in zip(DEMO_APPS, results):
                    if spec["id"] == "opshub-floor":
                        url = (r.get("url") or "http://127.0.0.1:8770/") if r.get("ok") else ""
                        break
        if url:
            webbrowser.open(url)
    return 0 if not failed else 1


if __name__ == "__main__":
    raise SystemExit(main())

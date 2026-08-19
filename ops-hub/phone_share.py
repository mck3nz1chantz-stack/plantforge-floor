#!/usr/bin/env python3
"""Phone share: one origin for OpsHub + tools, optional Cloudflare quick tunnel.

Work guest Wi‑Fi usually isolates clients — the phone cannot open http://<mac-lan>:8770/.
This proxy binds :8780 and mounts tools under /__tt /__5s /__mom /__ftq so a single
HTTPS tunnel works. Never binds :8768.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import signal
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

OPS_HUB = Path(__file__).resolve().parent
LAUNCHER = OPS_HUB.parents[2]
if str(LAUNCHER / "scripts" / "lib") not in sys.path:
    sys.path.insert(0, str(LAUNCHER / "scripts" / "lib"))

from local_app_serve import cache_dir_for, lan_ipv4  # noqa: E402

PROXY_PORT = 8780
MAP_HOST = ("127.0.0.1", 8770)
MOUNTS = (
    ("/__tt", ("127.0.0.1", 8771)),
    ("/__5s", ("127.0.0.1", 5175)),
    ("/__mom", ("127.0.0.1", 5176)),
    ("/__ftq", ("127.0.0.1", 5177)),
)
SKIP_REQ_HEADERS = {
    "host",
    "connection",
    "content-length",
    "transfer-encoding",
    "keep-alive",
    "proxy-connection",
    "te",
    "trailer",
    "upgrade",
}
SKIP_RES_HEADERS = {
    "transfer-encoding",
    "connection",
    "keep-alive",
    "content-encoding",
    "content-length",
}


def _route(path: str) -> tuple[tuple[str, int], str, str | None]:
    for prefix, target in MOUNTS:
        if path == prefix or path.startswith(prefix + "/"):
            rest = path[len(prefix) :] or "/"
            if not rest.startswith("/"):
                rest = "/" + rest
            return target, rest, prefix
    return MAP_HOST, path or "/", None


def _inject_base(html: bytes, prefix: str) -> bytes:
    base = f'<base href="{prefix}/">'
    low = html.lower()
    idx = low.find(b"<head")
    if idx < 0:
        return html
    gt = low.find(b">", idx)
    if gt < 0:
        return html
    return html[: gt + 1] + base.encode("utf-8") + html[gt + 1 :]


class PhoneShareHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt: str, *args) -> None:
        sys.stderr.write("[phone-share] " + (fmt % args) + "\n")

    def do_GET(self) -> None:  # noqa: N802
        self._proxy()

    def do_HEAD(self) -> None:  # noqa: N802
        self._proxy()

    def do_POST(self) -> None:  # noqa: N802
        self._proxy()

    def do_PUT(self) -> None:  # noqa: N802
        self._proxy()

    def do_PATCH(self) -> None:  # noqa: N802
        self._proxy()

    def do_DELETE(self) -> None:  # noqa: N802
        self._proxy()

    def do_OPTIONS(self) -> None:  # noqa: N802
        self._proxy()

    def _proxy(self) -> None:
        parts = urlsplit(self.path)
        target, up_path, prefix = _route(parts.path)
        qs = f"?{parts.query}" if parts.query else ""
        body = b""
        length = int(self.headers.get("Content-Length") or 0)
        if length:
            body = self.rfile.read(length)
        headers = []
        for key, val in self.headers.items():
            if key.lower() in SKIP_REQ_HEADERS:
                continue
            headers.append((key, val))
        conn = HTTPConnection(target[0], target[1], timeout=30)
        try:
            conn.putrequest(self.command, up_path + qs, skip_host=True, skip_accept_encoding=True)
            conn.putheader("Host", f"{target[0]}:{target[1]}")
            conn.putheader("Connection", "close")
            conn.putheader("Accept-Encoding", "identity")
            if body:
                conn.putheader("Content-Length", str(len(body)))
            for key, val in headers:
                conn.putheader(key, val)
            conn.endheaders()
            if body:
                conn.send(body)
            resp = conn.getresponse()
            raw = resp.read()
            ctype = (resp.getheader("Content-Type") or "").lower()
            if prefix and "text/html" in ctype:
                raw = _inject_base(raw, prefix)
            self.send_response(resp.status, resp.reason)
            for key, val in resp.getheaders():
                if key.lower() in SKIP_RES_HEADERS:
                    continue
                if key.lower() == "location" and prefix:
                    val = _rewrite_location(val, prefix, target)
                self.send_header(key, val)
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(raw)
        except OSError as exc:
            msg = f"upstream {target[0]}:{target[1]} failed: {exc}\n".encode()
            self.send_response(502)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(msg)))
            self.end_headers()
            self.wfile.write(msg)
        finally:
            conn.close()


def _rewrite_location(val: str, prefix: str, target: tuple[str, int]) -> str:
    if val.startswith("/"):
        return prefix + val
    try:
        u = urlsplit(val)
        if u.hostname in ("127.0.0.1", "localhost", target[0]) and (
            u.port == target[1] or u.port is None
        ):
            return prefix + (u.path or "/") + (f"?{u.query}" if u.query else "")
    except ValueError:
        pass
    return val


def write_share_manifest(public_url: str | None, proxy_url: str) -> None:
    payload = {
        "schema": "OpsHubPhoneShare.v1",
        "proxyUrl": proxy_url,
        "publicUrl": public_url,
        "lanUrl": lan_share_url(),
        "port": PROXY_PORT,
        "updatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "mounts": {
            "timetrack": "/__tt/",
            "5s-anchor": "/__5s/",
            "moms-app": "/__mom/",
            "ftq-app": "/__ftq/",
        },
    }
    text = json.dumps(payload, indent=2) + "\n"
    dests = [OPS_HUB / "phone-share.json"]
    try:
        dests.append(cache_dir_for(8770, "OpsHub floor map") / "phone-share.json")
    except Exception:
        pass
    for path in dests:
        try:
            path.write_text(text, encoding="utf-8")
        except OSError:
            pass


def start_proxy() -> ThreadingHTTPServer:
    httpd = ThreadingHTTPServer(("0.0.0.0", PROXY_PORT), PhoneShareHandler)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd


def _cloudflared_bin() -> str | None:
    found = shutil.which("cloudflared")
    if found:
        return found
    brew = Path("/opt/homebrew/opt/cloudflared/bin/cloudflared")
    if brew.is_file():
        return str(brew)
    return None


def _drain_stdout(proc: subprocess.Popen) -> None:
    """Keep reading cloudflared output so a full pipe cannot stall/kill the tunnel."""

    def run() -> None:
        try:
            if proc.stdout:
                for _line in proc.stdout:
                    pass
        except Exception:
            pass

    threading.Thread(target=run, daemon=True).start()


def start_quick_tunnel(local_url: str) -> tuple[subprocess.Popen | None, str | None]:
    exe = _cloudflared_bin()
    if not exe:
        return None, None
    proc = subprocess.Popen(
        [exe, "tunnel", "--url", local_url, "--no-autoupdate"],
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        start_new_session=True,
    )
    url = None
    deadline = time.time() + 25
    assert proc.stdout is not None
    while time.time() < deadline:
        if proc.poll() is not None:
            proc.stdout.read()
            break
        line = proc.stdout.readline()
        if not line:
            time.sleep(0.05)
            continue
        m = re.search(r"https://[a-z0-9-]+\.trycloudflare\.com", line, re.I)
        if m:
            url = m.group(0).rstrip("/") + "/"
            break
    _drain_stdout(proc)
    return proc, url


def stop_tunnel(proc: subprocess.Popen | None) -> None:
    if not proc or proc.poll() is not None:
        return
    try:
        os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
    except (ProcessLookupError, PermissionError, OSError):
        try:
            proc.terminate()
        except OSError:
            pass
    try:
        proc.wait(timeout=4)
    except subprocess.TimeoutExpired:
        try:
            os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
        except (ProcessLookupError, PermissionError, OSError):
            pass


def lan_share_url() -> str | None:
    ip = lan_ipv4()
    if not ip:
        return None
    return f"http://{ip}:{PROXY_PORT}/"


def notify(title: str, body: str) -> None:
    script = (
        f'display notification {json.dumps(body)} with title {json.dumps(title)}'
    )
    subprocess.run(["osascript", "-e", script], check=False, capture_output=True)


def copy_pasteboard(text: str) -> None:
    try:
        proc = subprocess.Popen(["pbcopy"], stdin=subprocess.PIPE, text=True)
        proc.communicate(text, timeout=2)
    except (OSError, subprocess.TimeoutExpired):
        pass


def print_urls(public: str | None, *, reason: str | None = None) -> None:
    lan = lan_share_url()
    if reason:
        print(f"\n[{reason}]")
    print(f"Phone proxy: http://127.0.0.1:{PROXY_PORT}/  (map+tools, never :8768)")
    if lan:
        print(f"Home / same Wi‑Fi: {lan}")
        print("  Use this when the phone and Mac share a network (no guest isolation).")
    if public:
        print(f"Phone HTTPS: {public}")
        print("  Isolated guest Wi‑Fi only. Wi‑Fi change kills this URL — wait for a new one here.")
        copy_pasteboard(public)
    else:
        print("No live Cloudflare tunnel yet. Home LAN URL still works if the phone is on this Wi‑Fi.")
        if lan:
            copy_pasteboard(lan)
    print("Keep this Terminal open. Ctrl+C stops the share (floor :8770 stays up).\n")
    notify(
        "OpsHub phone share",
        (public or lan or "proxy only") + (" · copied" if (public or lan) else ""),
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="OpsHub phone share (guest Wi‑Fi bypass)")
    parser.add_argument("--no-tunnel", action="store_true", help="Proxy only, no Cloudflare URL")
    parser.add_argument("--open", action="store_true")
    args = parser.parse_args()

    ensure = OPS_HUB / "ensure-demo-apps.py"
    subprocess.run([sys.executable, str(ensure)], check=False)

    httpd = start_proxy()
    proxy_url = f"http://127.0.0.1:{PROXY_PORT}/"
    public = None
    tunnel_proc = None
    lan_seen = lan_ipv4()
    last_restart = 0.0

    def bring_up_tunnel(*, reason: str) -> None:
        nonlocal public, tunnel_proc, last_restart
        stop_tunnel(tunnel_proc)
        tunnel_proc = None
        public = None
        last_restart = time.time()
        proc, url = start_quick_tunnel(proxy_url)
        tunnel_proc = proc
        public = url
        write_share_manifest(public, proxy_url)
        print_urls(public, reason=reason)

    if not args.no_tunnel:
        bring_up_tunnel(reason="started")
    else:
        write_share_manifest(None, proxy_url)
        print_urls(None, reason="proxy only")

    if args.open:
        import webbrowser

        webbrowser.open(public or lan_share_url() or proxy_url)

    try:
        while True:
            time.sleep(1.5)
            if args.no_tunnel:
                continue
            lan_now = lan_ipv4()
            ip_changed = lan_now != lan_seen and (lan_now or lan_seen)
            dead = tunnel_proc is None or tunnel_proc.poll() is not None
            if not (dead or ip_changed):
                continue
            if time.time() - last_restart < 8:
                continue
            why = "Wi‑Fi / LAN IP changed" if ip_changed else "cloudflared died"
            if ip_changed:
                print(f"LAN IP {lan_seen!r} → {lan_now!r}")
            lan_seen = lan_now
            bring_up_tunnel(reason=why)
    except KeyboardInterrupt:
        print("\nStopping phone share")
    finally:
        httpd.shutdown()
        stop_tunnel(tunnel_proc)
        write_share_manifest(None, proxy_url)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

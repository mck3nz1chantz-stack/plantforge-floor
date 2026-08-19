#!/bin/bash
# One HTTPS link for phone tests when guest Wi‑Fi blocks device-to-device LAN.
# Proxy :8780 → map :8770 + tools. NEVER :8768.
cd "$(dirname "$0")" || exit 1
export PYTHONDONTWRITEBYTECODE=1
echo "Starting OpsHub phone share (Cloudflare quick tunnel)…"
echo "Keep this Terminal window open. After you change Wi‑Fi, wait for a NEW https URL"
echo "(old trycloudflare links never recover). At home, http://<this-Mac>:8780/ is enough."
/usr/bin/env python3 "./phone_share.py" --open
status=$?
if [ "$status" -ne 0 ]; then
  osascript -e 'display notification "Phone share did not start. Check Terminal." with title "OpsHub"' 2>/dev/null || true
fi
exit "$status"

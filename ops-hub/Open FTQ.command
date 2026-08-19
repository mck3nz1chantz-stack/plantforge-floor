#!/bin/bash
# Start (or reuse) FTQ static demo on :5177 — does not run Vite.
cd "$(dirname "$0")" || exit 1
export PYTHONDONTWRITEBYTECODE=1
/usr/bin/env python3 "./ensure-demo-apps.py" --only ftq-app --open
status=$?
if [ "$status" -ne 0 ]; then
  osascript -e 'display notification "FTQ did not start. Build FtqApp/dist then retry." with title "FTQ"' 2>/dev/null || true
fi
exit "$status"

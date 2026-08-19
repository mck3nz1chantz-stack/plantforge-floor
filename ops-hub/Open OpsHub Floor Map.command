#!/bin/bash
# OpsHub floor map demo — static servers only (no Vite).
# Ports: map :8770 · TimeTrack :8771 · 5S :5175 · MOM :5176 · FTQ :5177
# NEVER bind :8768 (Architecture Map).
cd "$(dirname "$0")" || exit 1
export PYTHONDONTWRITEBYTECODE=1
/usr/bin/env python3 "./ensure-demo-apps.py" --open
status=$?
if [ "$status" -ne 0 ]; then
  osascript -e 'display notification "One or more plant apps did not start. Check Terminal." with title "OpsHub"' 2>/dev/null || true
fi
exit "$status"

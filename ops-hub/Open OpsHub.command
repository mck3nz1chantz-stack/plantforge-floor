#!/bin/zsh
# OpsHub floor UI — static demo via ensure-demo-apps.py (map :8770).
# NEVER bind OpsHub to :8768. NEVER npm run dev as the floor start path.

set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE" || exit 1
export PYTHONDONTWRITEBYTECODE=1
exec /usr/bin/env python3 "./ensure-demo-apps.py" --open

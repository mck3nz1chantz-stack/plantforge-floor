# OpsHub

**Mission:** Area-first plant **home base** — map → area → tool tray (vision).  
**SSOT:** `OPSHUB.md` · `../plan/OPSHUB_AREA_FIRST_MISSION.md`

## Open (Phase 2 — entry diet)

| Action | Result |
|--------|--------|
| Double-click **`Open OpsHub.command`** | **Studio path** → AppHub `?family=plantforge` (portfolio / open industrial apps). **Does not** bind :8768. |
| **`Open OpsHub Floor Map.command`** | Optional **floor map demo** on **:8770** (+ tool static servers) |
| **`DEMO_SCRIPT.md`** | Cold tablet dogfood path (orchestration MVP O0–O6) |
| **`Rebuild Demo Apps.command`** | Production `dist/` for 5S + MOM (after app code changes) |

| Surface | Port | Notes |
|---------|------|--------|
| AppHub plantforge | **8767** | **Default studio open** for OpsHub |
| Architecture Map | **8768** | Launcher graph — **never** reuse for OpsHub |
| Floor map demo | **8770** | This folder’s `index.html` map shell |
| TimeTrack (map demo tools) | **8771** | Static project root when map demo starts |
| 5S / MOM / FTQ | **5175 / 5176 / 5177** | `dist/` static (map tool tray + Open FTQ.command) |

**Why static, not Vite, for floor demos:** Vite cold-start / esbuild hangs broke tablet demos. Vite remains the **dev** tool (`npm run dev` in the app folder after freeing the port).

**Studio portfolio** remains AppHub `:8767`. Layout data: workspace `localStorage` keys — see `plant-workspace.v1.md`.

## Floor rituals (why OpsHub exists)

1. Morning staffing (TimeTrack → OpsMap)  
2. Help operator (FTQ → MOM / 5S)  
3. CellHealth pack → WTL / CI

Detail: `OPSHUB.md` · area-first mission under `plan/`.

**If an app opens blank / skeleton HTML:** required files failed (often iCloud skip). SSOT: **`REQUIRED.txt`**. `ensure-demo-apps.py` will not treat `/` 200 as healthy. Recover the named files — do not re-copy the whole Desktop tree.

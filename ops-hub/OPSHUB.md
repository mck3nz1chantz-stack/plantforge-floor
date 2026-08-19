# PlantForge — OpsHub (area-first plant home base)

**Status:** Vision locked 2026-07-24 · **Phase 2 entry (2026-07-29):** studio default = AppHub plantforge; floor map demo = :8770 (not :8768)  
**Brand:** OpsHub · **Parent forge:** PlantForge · **Studio portfolio:** AppHub  
**Mission SSOT:** `plan/OPSHUB_AREA_FIRST_MISSION.md`  
**Contracts:** `data-model/plant-context.v1.md` · map lenses `data-model/map-layer.v1.md`  
**Orchestration law:** `plan/OPSHOME_MAP_LAYERS_ORCHESTRATION.md` (sign-in → area lock → map filters)  
**Plant end state:** `plan/PERSPECTIVE_END_STATE.md` — long-term shell is Ignition Perspective; multi-tab is pilot only; prefer same-tab navigate before iframe panels  
**OpsHome:** same-tab tools use the **OpsHome** CTA (`returnUrl` → cell hub; fallback `http://127.0.0.1:8770/`) — see `data-model/plant-context.v1.md` § OpsHome CTA  
**Area of expertise (O1):** after sign-in, non-`allCells` roles hit **Pick your area** (`view-area-pick`); lock persists hub↔map; last area in `localStorage opshub_last_area_v1`; Change area on map bar or session chip.  
**Map filters (O2):** chip row Layout · 5S · Operator · Issues · TimeTrack on map; active `sessionStorage opshub_map_layer_v1`; legend under chips; heat is paint-only (does not clear place lock). Layer id `stdwork` stays internal.  
**Paint adapters (O3):** `loadMapLayer(layerId, placeLock, session)` → MapLayer.v1; fixture `localStorage opshub_map_layer_feed_{layerId}_v1` then mock/derived builders (`5s.stationAudit`, `staff.placement`, `mom.openIssues`, `timetrack.studyStatus`).  
**App switch (O4):** `openTool` always re-injects PlantContext + `returnUrl` to the zoomed area directory (`?cell=&cellId=&view=area&layer=`); hub is fallback (`view=hub`). Map area tray when place locked.  
**Role map scope (O5):** TMO/assigned roles dim (default) or hide unassigned cells — `localStorage opshub_map_scope_mode_v1`; admin/`allCells` full plant; place-lock cell gets `cell-expertise` highlight; never clears place lock or map layer.  
**Cold tablet demo (O6):** `DEMO_SCRIPT.md` — Kenzi → ASM05 → 5S/Operator filters → open tool → OpsHome; map footer hint via `updateShopMapNote` (respects place lock). Orchestration MVP acceptance in STATUS.  
**Auth D People:** Admin → **People** — roster CRUD + multi-cell assign (`PlantRoster.v1` per workspace).  
**Auth E Notifs:** header bell · `PlantNotification.v1` bag · mark read · operator **Request collab**.  
**Derived layers:** 5S/Issues heat from shell pulse when present; Operator from staff.placement.  
**M1 sticky filters:** `#map-layer-bar` sticky footer on plant map — active pill · chips · one-line legend · pulse/toast/edge flash on `setMapLayer`; never clears place lock.  
**D0 diagnostic filter:** same MapLayer chips on plant map, zoomed `view=area` crop (`#area-dir-layer-bar`), and station page. Switch paints only (crop tint + station heat). Place lock + mapDepth stay. URL `layer=` + `view=area|stations`.  
**M2 station map:** after area lock → **Open stations** → `mapDepth=stations` · `?view=stations&layer=` · station nodes (St.1/St.2) painted by MapLayer; tap opens tool with station in PlantContext; **Area map** back keeps expertise. Law: `plan/OPSHOME_STATION_MAP_HIERARCHY.md`.  
**Z0/Z1 cell directory:** tap a defined cell (ASM55/ASM05 bbox+polygon) → CSS crop fills the map (`mapDepth=zoom`, `view=area`). That crop **is** the directory. **H1:** map ~70–80% width; app pins live in **side rails** (phone: slim strip under the crop). **Plant map** backs out without clearing place lock. Kiosk Z2 not yet.  
**H0 PlaceTree:** ASM05 seed Vista · Open Supports · Eames · Misc (`fixtures/place-tree-asm05.v1.json` + shell seed).  
**H2/H3:** named stations paint on the crop; tap = `view=station` page (methods). Not CSS plant-zoom. Open stations stays on the crop (`view=stations`).

---

## Intent

**Device home base for the floor** — not a flat list of products.

```
Sign in → pick area of expertise (TMO/op)
    → Shop Floor Map (OpsMap layer) · area locked
    → tap area / cell
    → Area hub + tool tray
    → open specialist app with PlantContext
    → OpsHome CTA returns to same area hub
```

Pipeline **forges** tools (PlantForge).  
OpsHub **runs the shift** (place → tools → pulse).  
AppHub **tracks the portfolio** (studio open-links + bugs).

---

## Why not “just AppHub cards”?

| Surface | Audience | Job |
|---------|----------|-----|
| **OpsHub** | TMO, Facilitator, WTL, operators on shift | Place-first kit + communication under load |
| **AppHub** | You (studio operator) | Portfolio, create handoff, bug ledgers |

Industrial open-links may still appear under AppHub `?family=plantforge`. That does **not** replace the area-first home base.

---

## Floor rituals (must support)

Full detail: `plan/OPSHUB_AREA_FIRST_MISSION.md`.

1. **Morning set** — demand + TimeTrack std work → headcount/placement → **OpsMap**.  
2. **Help operator** — e.g. scratched part → **FTQ** → (too many?) **M.O.M.** → (workplace cause?) **5S**.  
3. **Aggregate & send** — **CellHealth** pack (FTQ, OR%, UPLH, downtime, reliability, ahead/behind, LV%, …) → WTL / CI / manager.

Goal: people stop drowning in **paper + disconnected systems**.

---

## Hard rules

1. **Links + context, not embedding** — no app cores inside OpsHub.  
2. **Apps standalone** — each `$PROJECT` under `ChantzMediaProjects/`.  
3. **PlantContext on open** — area/cell/station (and labels) travel with the launch.  
4. **Facts optional offline** — core app work never requires the hub network.  
5. **Single plant layout language** — `PlantLayout.v1` ids shared across apps.  
6. **Registry for tool metadata** — AppHub `registry.json` remains studio SSOT for open URLs; OpsHub adds layout + bindings (may reference same app ids).  
7. **Do not dual-edit** deprecated empty `ops-hub/registry.json` for studio list — extend via layout/bindings + AppHub apps.

---

## Tool tray (industrial mission)

| App id | Role on the floor |
|--------|-------------------|
| `timetrack` | TimeTrack / times / manning math source |
| `ftq-app` | First time quality capture (planned product) |
| `moms-app` | Issues / severity workflow |
| `5s-anchor` | 5S audits / red tags / workplace causes |
| `cellhealth` | KPI visualizer + share pack (planned) |
| `training-portal` | Skills / qualification (planned) |
| OpsMap | Shell map + staffing picture + status chips |

---

## Open (Phase 2 entry diet · 2026-07-29)

| Need | Path |
|------|------|
| **Studio / industrial list (default)** | **`Open OpsHub.command`** → AppHub `http://127.0.0.1:8767/?family=plantforge` |
| **Floor map demo (optional)** | **`Open OpsHub Floor Map.command`** → `http://127.0.0.1:8770/` on the Mac; binds `0.0.0.0` and prints `http://<LAN-ip>:8770/` for phone. Tools :8771 · :5175 · :5176 · :5177 |
| **Phone on guest Wi‑Fi** | **`Open OpsHub Phone Share.command`** → local proxy **:8780** + Cloudflare quick tunnel (https). Isolated guest networks cannot use the LAN IP. Keep Terminal open. Never :8768. |
| **Architecture Map** | Desktop **Architecture Map.command** → **:8768** only (OpsHub must never bind 8768) |
| **Rebuild 5S/MOM dist** | `Rebuild Demo Apps.command` (after app code changes) |
| Edit tool tray URLs | `ops-hub/tools.json` (map demo) · AppHub `registry.json` studio SSOT |
| Mission / rituals | `plan/OPSHUB_AREA_FIRST_MISSION.md` |
| Forge new app | `PlantForge` skill |
| Dev 5S/MOM | Free port, then `npm run dev` in the app project (Vite — not for floor demo) |

---

## Shell behavior (v1)

| View | Behavior |
|------|----------|
| **Shop map home** | Default image `assets/Mockshopfloorlayout.jpg` (user mock); admin can replace |
| **Admin modal** | Plant name · swap floor image · reset default · cell list rename/delete |
| **Define Cells** | **Trace** (finger freehand → simplify → name → solidify) or **Dots** (tap corners → Close shape) |
| **Area hub** | Tap solidified cell → tool tray; open tools with PlantContext query + sessionStorage |
| **Persistence** | Per-workspace keys `opshub_ws_{id}_layout_v1` + registry `opshub_workspace_registry_v1` |
| **Data workspaces** | **Default = Demo** (multiple demos allowed). **Real Test** = clearly labeled isolated plant data. Admin → **Data** tab: switch, new/duplicate/rename/delete demos, load golden path, export/import JSON. Spec: `data-model/plant-workspace.v1.md` |
| **Chrome** | Header badge **DEMO · {name}** or **REAL TEST** (tap → Data tab) |
| **P3 staffing** | TimeTrack approve → `stdwork.snapshot` (postMessage + workspace bag) → Staff shows R and auto N = ceil(D/(R×H×OR)); manual override; **Demo R=6** inject |

Polygons stored as **percent coords** (0–100) of the image box so they scale with the viewport.

### Workspace law

1. Open on a **Demo** workspace by default (golden path · ASM05).  
2. Keep as many demos as you want (tablet scripts, training, saved imports).  
3. **Real Test** never auto-seeds golden path fiction.  
4. Export/import packs (`PlantWorkspaceExport.v1` / `PlantScenarioPack.v1`) for previous demos.

---

## Files

| File | Role |
|------|------|
| `index.html` · `opshub.css` · `opshub.js` | Map home + admin + define cells |
| `assets/Mockshopfloorlayout.jpg` | Default floor plan (desktop mock) |
| `tools.json` | Tool tray links |
| `Open OpsHub.command` | **Studio default** → AppHub `?family=plantforge` (no :8768) |
| `Open OpsHub Floor Map.command` | Optional map shell on **:8770** |
| `registry.json` | Deprecated pointer — do not maintain |
| `OPSHUB.md` | This doc |

---

## Related

| Doc | Role |
|-----|------|
| `plan/OPSHUB_AREA_FIRST_MISSION.md` | Rituals, KPIs, paper sunset, SCADA fit |
| `plan/OPSHOME_MAP_LAYERS_ORCHESTRATION.md` | Area expertise + map filter heat layers |
| `plan/ARCHITECTURE.md` | Layers A–D |
| `data-model/plant-context.v1.md` | PlantContext / Layout / Fact |
| `data-model/map-layer.v1.md` | MapLayer / registry (paint lenses) |
| `products/apphub/PRODUCT_CORE.md` | Studio portfolio parent |
| `PRODUCT_CORE.md` | PlantForge forge program |

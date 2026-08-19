# PlantForge — Status + Continue

**Program identity:** `PRODUCT_CORE.md` · **Plan:** `plan/EVOLVING_PLAN.md`  
**Updated:** 2026-08-19 (TimeTrack capture S1 shipped; next OpsHome multi-app UX)

| Field | Value |
|-------|--------|
| **Program phase** | **2** (forge apps) |
| **Phase name** | forge |
| **Status** | `active` |
| **Active keep** | **TimeTrack** → `~/ChantzMedia/ChantzMediaProjects/TimeTrack` (`standardized-work`) |
| **Redo-ok** | FTQ · 5S · MOM · floor-demo shells (not TimeTrack engine) |
| **Production reference** | **TimeTrack** (same path) |
| **Paused** | no |

## Portfolio (apps)

| Product | Archetype | Path | Status |
|---------|-----------|------|--------|
| **TimeTrack** | `standardized-work` | `~/ChantzMedia/ChantzMediaProjects/TimeTrack` | **Keep** — **v4.2.4** recovered 2026-08-18 from live Pages + GitHub; proven **:8771**; mechanics `docs/plantforge/MECHANICS_KEEP.md` |
| **5S Anchor** | `five-s-guider` | `~/ChantzMedia/ChantzMediaProjects/5SAnchor` | **redo-ok** · do not recover from iCloud |
| **M.O.M.'s App** | `issues-mom` | `~/ChantzMedia/ChantzMediaProjects/MomsApp` | **redo-ok** · port **5176** · do not recover from iCloud |
| Training Portal | `training-portal` | — | Not started |
| **FTQ App** | `ftq` | `~/ChantzMedia/ChantzMediaProjects/FtqApp` | **redo-ok** · reconstructed `dist/` disposable · port **5177** |
| **CellHealth** | `cell-health` | — | **Planned** (KPI pack / visualizer) |
| **OpsMap** | shell layer | OpsHub | **Map home v1** (layout + define cells; staffing chips later) |

## OpsHub

| Field | Value |
|-------|--------|
| **Status** | **P0–P7** + **Z1** + **T-nav** + **L0** + **Phone Field tab** + **H0–H5** + **TimeTrack S1** + **M1 cell sentence** + **M2 return chrome (5S/MOM/FTQ)**. **Next:** H6 parked unless asked. |
| **Mission SSOT** | `plan/OPSHUB_AREA_FIRST_MISSION.md` |
| **Contracts** | `data-model/plant-context.v1.md` · `data-model/map-layer.v1.md` |
| **Orchestration** | `plan/OPSHOME_MAP_LAYERS_ORCHESTRATION.md` |
| **Open (studio)** | `Open OpsHub.command` → AppHub `http://127.0.0.1:8767/?family=plantforge` |
| **Open (floor map demo)** | `Open OpsHub Floor Map.command` → `http://127.0.0.1:8770/` (+ TT :8771 · 5S :5175 · MOM :5176) |
| **Default layout** | `ops-hub/assets/Mockshopfloorlayout.jpg` |
| **Architecture Map** | `:8768` only — **OpsHub must never bind 8768** |
| **Docs** | `ops-hub/OPSHUB.md` · cold demo `ops-hub/DEMO_SCRIPT.md` |
| **Do not** | Dual-edit deprecated `ops-hub/registry.json` · confuse AppHub portfolio with plant map home base |

## Allowed work now

- Phase 2 slices on **MomsApp**  
- Phase 2 slices on **5SAnchor**  
- **TimeTrack** when user is in that project  
- **OpsHub shell** under `products/plantforge/ops-hub/` (map, define cells, tools.json)  
- **Studio portfolio** open-links: AppHub `shell/registry.json`  
- **No** specialist app cores inside OpsHub (TimeTrack/MOM/etc. stay separate `$PROJECT`s)  
- TimeTrack = **pattern source**, not copy-paste law  

## Next

**Golden path:** `plan/GOLDEN_PATH_ASM05_PHASED.md`  
**Auth / roles / notifs:** `plan/OPSHUB_AUTH_ROLES_NOTIFICATIONS.md`  
**OpsHome orchestration (active product path):** `plan/OPSHOME_MAP_LAYERS_ORCHESTRATION.md` · handoff `docs/session/HANDOFF_PROMPT_OPSHOME_ORCHESTRATION.md`  
**Perspective end state:** `plan/PERSPECTIVE_END_STATE.md` (tabs = pilot; near-term = **same-tab** open, not monorepo/iframe)  
**Workspaces:** `data-model/plant-workspace.v1.md`

1. ~~**P0–P6 + Available Staff + static demo serve**~~  
2. ~~**Auth A+B**~~ — mock login, roster, map scope, MOM field matrix  
3. ~~**Same-tab open**~~ — default `location.assign`; Admin Data checkbox + long-press = new tab  
4. ~~**Auth C**~~ — session on openTool; MOM/5S honor identity; TT `mode=view` for op/guest; kiosk guest  
5. ~~**O0 MapLayer contracts**~~ — `data-model/map-layer.v1.md` + pilot decisions in orchestration law.  
6. ~~**O1 area-of-expertise entry**~~ — sign-in → pick assigned cell → place lock · `opshub_last_area_v1` · view `area-pick` in ops-hub shell.  
7. ~~**O2 map layer switcher**~~ — filter chips Layout/5S/Operator/Issues/Std · `sessionStorage opshub_map_layer_v1` · heat mock tint (adapters later).  
8. ~~**O3 layer paint adapters**~~ — `loadMapLayer` fixture → mock/derived by `primarySourceKey` (5S / staff / MOM / stdwork); paint from MapLayer.v1 nodes.  
9. ~~**O4 app switch place lock**~~ — `buildPlantContext` + `returnUrl` with `view=hub&layer=`; map area tray; openTool always re-injects place.  
10. ~~**O5 role expertise map scope**~~ — unassigned cells dim (default) or hide; admin full plant; `cell-expertise` on place lock; `opshub_map_scope_mode_v1`.  
11. ~~**O6 cold tablet demo**~~ — `ops-hub/DEMO_SCRIPT.md`; map-hint SSOT; orchestration MVP acceptance below.  
12. ~~**Auth D People UI**~~ — Admin → People roster CRUD + multi-cell assign; export roster in workspace pack; Real Test bootstrap Admin only.  
13. ~~**Auth E Notifications**~~ — bell + badge · `opshub_ws_{id}_notif_v1` · seed / mark read · collab request · fact → notif.  
14. ~~**Live/derived map layers**~~ — 5S/Issues from pulse bag; Operator/stdwork already derived when shell data exists.  
15. ~~**P7 golden path polish**~~ — hub empty-state hints; DEMO_SCRIPT auth+P7 sections.  
16. ~~**M1 sticky filter chrome**~~ — sticky footer chips + active pill + pulse/toast/edge flash; never clears place lock.  
17. ~~**M2 station map depth**~~ — Open stations → `view=stations` · station paint · returnUrl restore · Area map back keeps expertise.  
18. ~~**M3 as next**~~ — polygons stay **optional**; do not block FTQ.  
19. ~~**P8 / F0–F3**~~ FTQ brief + scaffold + MOM handoff + 5S jump + `quality.ftq` + tray `:5177`.  
20. ~~F4 tablet FTQ~~ — **parked**. Operator 2026-08-18: do not recover/polish FTQ/5S/MOM unless asked.  
21. ~~**TimeTrack recover + prove + mechanics inventory**~~ — local 4.2.4 on `:8771`; keep-list `TimeTrack/docs/plantforge/MECHANICS_KEEP.md`.  
22. ~~**Z0+Z1 cell directory**~~ — dedicated `view-area` page: plant tap → **crop canvas** of defined cell + app pins on that crop (not CSS plant-zoom). OpsHome `view=area`.  
23. ~~**T-nav**~~ TimeTrack from OpsHome: no in-app Plant Floor; Back + **OpsHome · cell** → `returnUrl` `view=area`.  
24. ~~**L0 LAN/phone bind**~~ — floor `0.0.0.0` + LAN URL print + `openTool` host rewrite. Prove on iPhone Safari.  
25. ~~**L0 + Phone Field tab**~~ — LAN bind + copy URL + lock-in.  
26. ~~**H0–H3**~~ seed + rails + crop stations (Vista · Open Supports · Eames · Misc) + station method page. H4 TimeTrack map editor = **separate track** (keep timer math).  
27. Parked unless asked: Z2 kiosk polish · L1 home icon · Z3 role kit.  
28. Later: H4–H6 TimeTrack map editor + WTL approve populate.  
29. End state SSOT: `plan/PERSPECTIVE_END_STATE.md` · directory law: `plan/OPSHOME_DIRECTORY_ROLE_LAW.md`  
30. ~~**D0** filter at every depth~~ — same chips on plant map · `view=area` crop · station page; crop heat tint; switch never clears place lock.  
31. **D1–D4 parked** — resume via `docs/session/HANDOFF_PROMPT_OPSHOME_DIAGNOSTIC_FILTER.md` when Kenzi asks.  
32. ~~**R0–R3 mobile refine**~~ — directory scrolls; plant-map filter in-flow; Phone Share mounts round-trip on :8780 (DevTools). R4 cold-iPhone after Wi‑Fi change **not closed**. Tip superseded.
33. ~~**C0–C4 connect + GUI**~~ — Phone CTA pinned first-row + login card above roster; `resolvePhoneUrl` prefers live LAN `:8780`, probes trycloudflare, never copies a dead host. Header `[hidden]` restack. Cache `8770-opshub-floor-map` updated. **Kenzi still must prove iPhone + Wi‑Fi change.** Tip: `docs/session/HANDOFF_PROMPT_OPSHOME_CONNECT_GUI.md`. D1–D4 parked. H4 parked.
34. ~~**C0–C4 connect + GUI**~~ (Phone CTA / LAN :8780) — Kenzi said phone version works; residual polish parked. Tip superseded.
35. ~~**E0 login PIN**~~ — roster rebuild parks `#login-pin-row` before `innerHTML`; PIN sits after selected card (Admin/Kenzi proved in DevTools 390×664). Sticky `:hover` on last roster card gated to `hover: hover`.
36. ~~**E0–E1 login PIN + outline handles + header hamburger + filter toast off chips**~~ — tip `HANDOFF_PROMPT_OPSHOME_LOGIN_MAP_EDIT.md` **superseded**. E2 insert-corner parked unless Kenzi still fights outlines.
37. ~~**W0–W5**~~ workspace bag + tester rack + TimeTrack chip + `workspaceId` on TimeTrack facts + TMO draft/WTL approve/tech-after-approve + OpsHub `v0.9.0` + Report bug → AppHub. Tip `HANDOFF_PROMPT_OPSHOME_WORKSPACE_SAVE.md` **implemented**.
38. ~~**P0 prove + H4**~~ bag proved 2026-08-19. Report bug → AppHub `opshub-floor` (no Arch Map link). H4 TMO add/rename stations in TimeTrack → PlaceTree bag.
39. ~~**H5**~~ WTL/Admin approve·reject stations; approved on crop; tech/op drafts hidden; no PlaceTree leak across demos. H6 parked unless asked.
40. ~~**TimeTrack capture R0–S1**~~ — Record Element halo + iOS audio click fallback + 280ms guard (`CAPTURE_UX_S0_SPEC.md`). Cache `8771-timetrack` copied. iPhone vibrate still N/A; Kenzi proves halo/click on device.
41. ~~**M1 cell one sentence**~~ — crop `#area-dir-hint` derived from PlaceTree + stdwork + pulse. Spec `plan/OPSHOME_CELL_SENTENCE_M1.md`. OpsHub **v0.9.3**.
42. ~~**M2 return chrome**~~ — 5S/MOM/FTQ dist headers: Back + cell chip + role + OpsHome · cell (44px, sticky). TimeTrack T-nav unchanged. Cache 5175/5176/5177 copied.
43. ~~**TT Plant Floor off OpsHome path + Apps dir**~~ — TimeTrack never opens in-app Plant Floor (standalone included). Back → OpsHome `:8770`.
44. ~~**Push TimeTrack-App**~~ — `mck3nz1chantz-stack/TimeTrack-App` `5d25aa6` on `main` (Pages Actions). 5S/MOM/FTQ have no matching keep-repo (5s-anchor GitHub is the TS source, not this floor `dist/`).
45. **Next:** H6 parked unless asked. D1–D4 parked. Tip: `docs/session/HANDOFF_PROMPT_OPSHOME_MULTIAPP.md`.

### Station hierarchy MVP acceptance (M1 + M2)

Law: `plan/OPSHOME_STATION_MAP_HIERARCHY.md` · handoff `docs/session/HANDOFF_PROMPT_OPSHOME_MAP_FILTER_STATION.md`

- [x] Filter chrome sticky / always shows active layer on map  
- [x] 5S ↔ Operator switch is visually obvious (paint + pill + toast + flash)  
- [x] Area lock → Open stations → filter heat on St.1 / St.2  
- [x] OpsHome restores `view=stations` + layer when encoded in returnUrl  
- [x] No app cores in ops-hub; map **:8770** only  

**Mission:** `opshome-map-filter-station` — **M1+M2 complete** (M3 geometry later).

### OpsHome orchestration MVP acceptance (O0–O6)

Script: `ops-hub/DEMO_SCRIPT.md` · law: `plan/OPSHOME_MAP_LAYERS_ORCHESTRATION.md`

- [x] TMO sign-in → area pick → area locked  
- [x] 5S + Operator filters show visible paint change on assigned cells  
- [x] Unassigned cells dim (O5); expertise cell highlighted  
- [x] Open tool + OpsHome returns to same area hub  
- [x] Admin full plant; Alex ASM55-only scope  
- [x] No bind `:8768`; no app cores under `ops-hub/`  

**Mission:** `opshome-orchestration` — **MVP complete** (re-verify on cold tablet before customer-facing demo).

**System-align handoff (aim launcher at PlantForge apps):** `docs/session/HANDOFF_PROMPT_PLANTFORGE_SYSTEM_ALIGN.md`  
**OpsHub deep handoff:** `docs/session/HANDOFF_PROMPT_OPSHUB_GOLDEN_PATH.md`  
**OpsHome orchestration (TMO → area → map filters / heat):** `docs/session/HANDOFF_PROMPT_OPSHOME_ORCHESTRATION.md` · law `plan/OPSHOME_MAP_LAYERS_ORCHESTRATION.md`

## Pause notes

- Hard-refresh OpsHub (floor map :8770) after pulls. **Default workspace = DEMO**. All mock PINs **`0000`**.  
- **Phone URL:** login **Phone** card + header **Phone** (first row, 44px). Copy uses **live** recommended URL: home `http://<lan>:8780/` when Phone Share is up; HTTPS only if probe succeeds. Stale trycloudflare is labeled dead and not copied. Current home LAN example `http://192.168.0.12:8780/`. Floor map still `:8770`.  
- **Guest Wi‑Fi:** client isolation blocks phone→Mac. Use `ops-hub/Open OpsHub Phone Share.command` (HTTPS trycloudflare via :8780). Keep that Terminal open. After Wi‑Fi change, wait for a **new** HTTPS line (watchdog) — old bookmarks die. Hotspot is the other path.  
- **Tablet dogfood:** `ops-hub/DEMO_SCRIPT.md` — Kenzi → ASM05 → 5S → Operator → open 5S → OpsHome.  
- Same-tab: use each app’s **OpsHome** CTA to return. New-tab needed for live `postMessage` staffing rates (or Demo R=6).  
- **OpsHome:** A–C done (dist patched/smoke, mobile TT polish, launcher prose + `references/opshome-cta-pattern.md`). Optional Slice D only if asked — handoff `docs/session/HANDOFF_PROMPT_OPSHOME_CTA.md`  
- Static serve: `Open OpsHub Floor Map.command` → map **:8770** · TT **:8771** · 5S **:5175** · MOM **:5176** · FTQ **:5177** (dev or `dist/`). Studio list: AppHub **:8767**.  
- **Note:** full `vite build` for 5S/MOM currently hangs on Tailwind transform in this environment; demo dist was surgically patched for OpsHome/:8770 until vite recovers.

- P1: 5S seed **v4** auto-wipes older demo DB once.  
- P3: D=100, R=6, H=50/6 → N=2.  
- **Later:** OpsMap cell station layout image.

---

## Continue protocol (`PlantForgeContinue`)

### Agent must read (in order)

1. **This file** — active app, portfolio, next  
2. Resume block for the named app (below)  
3. `plan/EVOLVING_PLAN.md` if program decisions open  
4. Active app: `$PROJECT/build-state.json` → `plantForge` + brief under `docs/plantforge/`  
5. `PRODUCT_CORE.md` § Isolation if workspace is ambiguous  

### Resume prompts

#### M.O.M.'s App (active forge)

```
PlantForgeContinue — M.O.M.'s App at ~/Desktop/ChantzMediaProjects/MomsApp
Pilot: 171st → Assembly → ASM55 → St.1. npm run dev → :5176
MVP: roles, report, board, hold, severity policy, kiosk QR, mock/clear/reset, export.
Next: phone/tablet trial on LAN; polish notify queues; optional multi-station kiosk labels.
```

#### 5S Anchor (active forge)

```
PlantForgeContinue — resume 5S Anchor at ~/Desktop/ChantzMediaProjects/5SAnchor.
Brief confirmed; MVP PWA offline demo exists (red tags, audits, actions, dashboard).
Next: phone trial, then visual standards photo upload + schedules polish, or Issues M.O.M. brief.
```

#### TimeTrack (production standardized-work)

```
ChantzMedia PlantForge — continue TimeTrack (standardized-work).
Read CHANTZMEDIA.md, build-state.json plantForge, docs/session/latest.md, TimeTrack-instructions.md.
UX redesign: v4.2.0 Phase 1 shop-map shell shipped. Plan: docs/plantforge/UX_REDESIGN_PHASED_PLAN.md
Path: ~/ChantzMedia/ChantzMediaProjects/TimeTrack · :8771
Next: only if Kenzi asks. Do not change timer math. Keep-list: docs/plantforge/MECHANICS_KEEP.md
```

#### FTQ App (active forge)

```
PlantForgeContinue — FtqApp at ~/Desktop/ChantzMediaProjects/FtqApp
npm run dev → :5177 · OpsHub tools.json ftq-app
F1–F3 shipped. Next F4 tablet: map → cell → FTQ scratch ×3 → MOM → 5S → OpsHome.
```

#### OpsHub / OpsHome (active — mobile + one-app)

```
PlantForgeContinue — OpsHome next (L0 LAN + layers).
Law: products/plantforge/plan/OPSHOME_ONE_APP_FEEL.md
Tip: docs/session/HANDOFF_PROMPT_OPSHOME_NEXT.md
T-nav shipped. First remaining: L0 LAN bind + tool host rewrite.
Never :8768. Do not rewrite TimeTrack math.
```

### End of session (when progress made)

1. Update this STATUS (portfolio + next + pause notes)  
2. Append `plan/CHANGELOG.md` if a decision flipped  
3. Touch `plan/EVOLVING_PLAN.md` only if program milestones moved  

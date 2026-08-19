# OpsHub — Cold tablet demo script (OpsHome orchestration MVP)

**Status:** O6 · **Port:** `http://127.0.0.1:8770/` · **Never** Architecture Map `:8768`  
**Law:** `../plan/OPSHOME_MAP_LAYERS_ORCHESTRATION.md` · **Shell:** `OPSHUB.md`  
**Start:** double-click `Open OpsHub Floor Map.command` · hard-refresh after pulls  
**PIN:** `0000` for all mock users  
**Phone (L0):** same Wi‑Fi; Terminal prints `Floor LAN: http://<en0-ip>:8770/` — or tap the **phone icon** / login **Copy phone URL**. Open that in Safari (not 127.0.0.1). **Lock in** on the Phone tab keeps the crop on this device.  
**Guest / isolated Wi‑Fi:** LAN IP will not load. Double-click `Open OpsHub Phone Share.command` and use the printed `https://….trycloudflare.com/` link (keep Terminal open). Alternative: iPhone hotspot, Mac joins, then LAN URL.

**If the phone URL never loads:** type `http://` (Safari will fail on `https://`). Mac firewall must **Allow incoming** for Python (`http.server` / `local_app_serve.py`) — loopback can work while LAN is blocked. Router “AP / client isolation” also blocks phone→Mac. Copy the live URL from login **Copy phone URL** or `/lan.json` (`floorUrl`) — do not reuse an old `192.168.*` IP after Wi‑Fi changes.

---

## Preflight (30 seconds)

| Check | Pass when |
|-------|-----------|
| Map serves | Browser opens `http://127.0.0.1:8770/` |
| Demo workspace | Header shows **DEMO · …** (not REAL TEST) |
| Cells present | ASM05 + ASM55 polygons visible after sign-in (if empty → **Load golden path**) |
| Tools (optional) | 5S `:5175` · MOM `:5176` · TT `:8771` for open-tool step |
| Cache | Hard-refresh (Cmd+Shift+R) so O5/O6 CSS/JS load |

---

## Primary path — Kenzi TMO (script for tablet)

**Time box:** ~2 minutes · tell the story out loud.

| # | Say / do | Expect |
|---|----------|--------|
| 1 | Open floor map · **Sign in → Kenzi** · PIN `0000` | Toast “Signed in as Kenzi (tmo)” · **Pick your area** |
| 2 | Tap **ASM05** (or **Continue · ASM05** if last area) | **Directory · ASM05** — crop fills the map · gold stroke + tray tools |
| 3 | Look at map | ASM05/ASM55 full opacity; **other cells dimmed** (Unassigned = Dim default) · **sticky filter footer** always visible |
| 4 | Sticky filter → **5S** | Active pill + toast “Filter · 5S” + edge flash · heat tint changes · area lock **stays** |
| 5 | Sticky filter → **Operator** | Paint + pill change again; lock **still ASM05** |
| 6 | Tap **Open stations** | Station map · **St.1 / St.2** cards; filters still sticky |
| 7 | Filter **5S** vs **Operator** on stations | Station node colors change; place lock kept |
| 8 | Tap a station (or map tray → **5S**) | Tool opens with station/cell PlantContext |
| 9 | In app tap **OpsHome** | Prefer `view=stations` from station map · else **zoomed ASM05** (`view=area`) |
| 10 | **Area map** (or header back on station map) | Back to zoomed directory · expertise **still ASM05** |
| 11 | Optional: **Plant map** then tap **ASM55** | ASM55 crop becomes directory |

**Pass criteria (primary):** steps 1–9 without re-sign-in or lost place lock; station path optional but preferred for filter demo.

---

## Contrast — Alex TMO (30 s)

| # | Do | Expect |
|---|-----|--------|
| 1 | Sign out → **Alex** · `0000` | Area pick shows **ASM55 only** |
| 2 | Pick ASM55 · view map | Only ASM55 fully interactive; other cells dim |
| 3 | Tap a dimmed cell | Toast “Not assigned…” |

---

## Contrast — Admin (20 s)

| # | Do | Expect |
|---|-----|--------|
| 1 | Sign out → **Admin Demo** · `0000` | Skips forced area pick · full plant |
| 2 | Map | **No** strong role dim · **no** Unassigned Dim/Hide row |
| 3 | Define Cells visible on map | Admin-only |

---

## MVP acceptance checklist

Copy into STATUS after a live run; mark `[x]` only when verified on device/browser.

### O0–O6 orchestration
- [x] TMO sign-in → area pick → area locked  
- [x] 5S + Operator filters show visible paint change on assigned cells  
- [x] Unassigned cells dim (O5); expertise cell highlighted (gold / “· here”)  
- [x] Open tool + OpsHome returns to same area hub  
- [x] Admin full plant; Alex ASM55-only scope  
- [x] No bind `:8768`; no app cores under `ops-hub/`  

### M1 + M2 station hierarchy
- [x] Sticky filter footer always shows active layer on map  
- [x] Filter switch is obvious (pill + toast + flash + paint)  
- [x] Open stations → St.1 / St.2 · filter paint at station grain  
- [x] OpsHome can restore `view=stations` + layer  
- [x] Area map back does not clear expertise  

*(Re-verify on cold tablet before customer demo.)*

---

## If something fails

| Symptom | Fix |
|---------|-----|
| Blank map / no cells | Admin → Data · Load/reset golden path · or seed banner **Load golden path** |
| Still on login after pick | Hard-refresh · clear site data for `:8770` if stale JS |
| Open tool fails | Confirm `Open OpsHub Floor Map.command` started TT/5S/MOM static ports |
| OpsHome lands wrong | Prefer same-tab open (Admin Data: tools in new tab **off**); returnUrl needs `view=hub` |
| Everything dim for Kenzi | Ensure assignment includes ASM05/ASM55 · load golden path cells |
| Filter clears area lock | Bug — should never; report with layer id + screenshot |

---

## Auth D/E path (People + notifications)

| # | Do | Expect |
|---|-----|--------|
| 1 | Admin · Settings → **People** | Roster list · Edit Kenzi cells · Add person |
| 2 | Reassign Alex → ASM05+ASM55 · save · re-sign as Alex | Alex can pick ASM05 |
| 3 | Sign in Kenzi · tap **bell** | Unread badge · demo notifs for ASM05/55 |
| 4 | Open notif → lands on cell hub | Marked read · badge drops |
| 5 | Op Demo · hub → **Request collab** | TMO Kenzi sees new access.requested notif |

## Live / derived map layers

| # | Do | Expect |
|---|-----|--------|
| 1 | Open ASM05 hub once (seeds pulse) · map filter **Issues** | Legend shows derived when pulse has MOM counts |
| 2 | Filter **5S** after hub open | Uses pulse when present (`sourceMode: derived`) |
| 3 | Filter **Operator** after Staff placements | `derived` from staff.placement |

## Golden path P7 (≤15 min)

1. Kenzi → ASM05 → TimeTrack (or Staff manual) → place St.1 / St.2  
2. Hub pulse shows staff / 5S / MOM · empty hint only if staff unset  
3. 5S → OpsHome → MOM open issues → OpsHome  

## Out of scope for this demo (do not apologize for)

- Real SSO / email-SMS plant gateways  
- Full live HTTP to 5S/MOM servers (shell uses pulse + staffing bags)  
- FTQ / CellHealth layers · station polygons · Perspective shell  
- WTL multi-area rollup  

---

## One-liner for the room

> “You sign in, lock the cell you own, open stations, switch heat filters you can always see in the sticky footer, open a full tool, and OpsHome drops you back on the same area — not a flat app catalog.”

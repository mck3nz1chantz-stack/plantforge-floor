# M1 — Cell one sentence (OpsHome crop)

**Mission:** `opshome-multiapp-ux` · **Slice:** M1  
**Status:** implemented 2026-08-19 (`ops-hub` v0.9.3) · **Date:** 2026-08-19  
**Not law until Kenzi says go implement.** Notes: `OPSHOME_MULTIAPP_UX_NOTES.md`

Crop should answer **“what’s next / is this cell healthy”** without opening TimeTrack, MOM, and 5S.

---

## Surface

| | |
|--|--|
| **Where** | Area directory crop (`view=area`) — `#area-dir-hint` |
| **Not** | Plant map cells, station-depth page, TimeTrack capture chrome |
| **Replace** | Directory-only copy (`“… crop — map is the directory · N stations … · apps in the rails”`) |
| **Keep nearby** | Station list + rails + filter chips (unchanged) |
| **Live region** | Hint already a `p`; set `aria-live="polite"` + `aria-atomic="true"` so a layer/fact refresh announces once |

Do **not** add a second paragraph, dashboard cards, or CellHealth.

---

## Sources (derive only — no new bags)

| Clause | Source | Functions already in `opshub.js` |
|--------|--------|----------------------------------|
| Place / stations | PlaceTree for cell | `placeTreeForCell` — approved vs proposed |
| Stdwork | Workspace `StdworkBag.v1` | `loadStdworkBag` · `findSnapshotForStation` |
| Issues | `CellPulseBag.v1` `.mom` | `getCellPulse` · `ingestPulseFact` (`issue.summary` / opened / closed) |
| 5S | Pulse `.fiveS` | same bag (`fiveS.status` / `fiveS.score`) |

Workspace isolation stays: bags keyed by `registry.activeId`. Demo vs Real Test never mix.

**Do not** recompute WACT, TAKT, OR%, or \(N=\lceil D/(R·H·OR)\rceil\). If a snapshot exists, report **presence** (and optional stored `unitsPerOpPerHour` only as a number already on the fact — no new math).

FTQ pulse exists on the bag; **omit from M1 sentence** unless Kenzi asks (CellHealth / quality still later).

---

## Grammar (one sentence, one line on tablet)

Template:

```
{cell}: {stations} · {stdwork} · {issues} · {5S}
```

Max ~90 characters when possible; wrap to two lines on 390px, never three. No em dash.

### Clauses

**Stations** (keep place-tree signal; shorter than today’s hint)

| Condition | Text |
|-----------|------|
| n approved ≥ 1, 0 pending | `{n} stn approved` |
| n approved, p pending | `{n} stn approved · {p} pending WTL` |
| none | `no approved stations` |

**Stdwork** (cell-level rollup of snapshots matching this cell)

| Condition | Text |
|-----------|------|
| ≥1 snapshot on an approved station | `stdwork: {k}/{n} stations` (k = stations with a snapshot) |
| snapshots exist but 0 approved stations | `stdwork: snapshot (unplaced)` |
| bag empty for this cell | `stdwork: none` |

Do not print WACT/TAKT strings. Optional tooltip (title): study name + `producedAt` date only.

**Issues**

| Condition | Text |
|-----------|------|
| `openCount === 0` | `issues: 0` |
| `openCount > 0` | `issues: {n} open` |
| pulse missing / null | `issues: —` |

**5S** (reuse `fiveSPulseLabel` meaning, shorter)

| Condition | Text |
|-----------|------|
| audit in progress / `audit_open` | `5S: audit open` |
| `due` or `openTags > 0` | `5S: due` or `5S: {n} tags` |
| `clear` | `5S: clear` |
| `lastScorePct` only | `5S: {pct}%` |
| missing | `5S: —` |

### Full examples

- `ASM05: 4 stn approved · stdwork: 1/4 stations · issues: 0 · 5S: clear`
- `ASM05: 4 stn approved · 1 pending WTL · stdwork: none · issues: 2 open · 5S: due`
- `ASM55: no approved stations · stdwork: none · issues: — · 5S: —`

Tone for **next action** (informative, not a second sentence): if any clause is warn-class, the **first** warn clause is enough (issues open / 5S due / pending WTL / stdwork none). Do not append “capture next vs approve next” as extra copy.

---

## Roles (same sentence)

Operator, TMO, WTL, CI, Admin all see the **same** derived line. Role-specific next-action lives in tools, not a forked sentence.

| Role | How they use it |
|------|-----------------|
| Operator | Read: am I on a cell that has standard + quiet issues |
| TMO | See stdwork holes → TimeTrack |
| WTL | Pending stations + issues/5S heat at a glance |
| CI | Snapshot coverage + 5S % if present |
| Admin | Same; workspace chip still names Demo vs Real |

---

## Refresh

Recompute inside `renderAreaDirectory` (already runs on crop). Also after:

- pulse ingest for this cell (`refreshHubPulseIfCell` sibling)
- stdwork ingest when matching cell
- PlaceTree approve/reject (H5 already re-renders crop)

No polling. No network.

---

## A11y / mobile / design

- Body ≥16px; hint stays secondary (`map-hint`) — bump to 15–16px if current is smaller
- Contrast: warn tokens already used on pulse chips; sentence is **text**, not color-only (clauses include numbers/words)
- One `aria-live="polite"` update per render; do not fire on every filter chip (filter is paint-only)
- Touch: hint is not a tap target; rails stay ≥44px
- `prefers-reduced-motion`: no new animation

---

## Do not

- New localStorage schema
- Merge app cores into `ops-hub/`
- Bind `:8768`
- Rewrite TimeTrack timer / WACT / TAKT / OR%
- Polish 5S/MOM/FTQ chrome (M2 later, only if asked)
- H6 PlaceTree consume in other apps
- Fake green: `issues: 0` only if pulse has `openCount === 0`; unknown is `—`

---

## Acceptance (M1)

- [x] ASM05 crop shows one derived line using bags + PlaceTree (`4 stn approved · stdwork: 0/4 · issues: — · 5S: —` on Demo A with empty pulse)
- [x] Empty / unknown uses `—` / `none`, not “healthy”
- [x] Filter chips do not rewrite the sentence (5S layer; line unchanged)
- [x] Hint is `aria-live="polite"` + `aria-atomic`
- [x] No timer math files touched
- [ ] Kenzi glance on tablet/phone
- [ ] Demo B switch (operator prove if crop stays after rack change)

---

## Implement (after Kenzi go)

1. `cellSentence(cell)` pure helper next to pulse helpers in `opshub.js`
2. `renderAreaDirectory` writes `#area-dir-hint`
3. HTML: `aria-live` / `aria-atomic` on hint
4. Tiny CSS if wrap/contrast needed (`ops-hub` tokens only)
5. Live prove :8770 ASM05 crop · Demo B empty contrast

**Stop after implement** for Kenzi glance before M2.

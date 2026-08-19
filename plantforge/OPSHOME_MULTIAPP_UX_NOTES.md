# OpsHome multi-app — who wants what (research notes)

**Date:** 2026-08-19 · **Not law.** Next mission: seamless floor → tool → OpsHome.  
Do not merge app cores into `ops-hub/`. Do not rewrite TimeTrack timer math.

## Roles (shop, not software titles)

| Role | Job on the floor | Wants from OpsHome | Pain today |
|------|------------------|--------------------|------------|
| **Operator** | Run the job, follow standard | One cell, current standard, next task, “am I on takt?” — **read**, not edit | App soup; login walls; TimeTrack view mode still a full study UI |
| **TMO** | Capture time, propose stations | Big Record, eyes-off confirm, cell lock, fast return to map | Capture still form-like; bounce between TT / map / setup sheet |
| **WTL / Supervisor** | Staff, approve, escalate | Who’s assigned, pending stdwork, open issues, 5S heat — **one glance** | Layers exist; no single “this cell is healthy / not” sentence |
| **CI / Engineer** | WACT vs TAKT, kaizen, FTQ | Snapshot numbers, export, compare stations | Facts live in bags; cross-app story is operator-assembled |
| **Admin** | Roster, workspace, demo vs real | Workspace bag, never mix demos, bug → AppHub | PIN/login still mocked; many ports |

## Seamless / productive / informative (priority, not S1)

1. **Same identity + place** everywhere — already PlantContext + returnUrl; prove round-trip on phone after Wi‑Fi change (R4 parked).
2. **One cell sentence** on OpsHome crop — spec `plan/OPSHOME_CELL_SENTENCE_M1.md` (M1). Derived from PlaceTree + stdwork bag + pulse (issues/5S). **No WACT/TAKT recompute**; snapshot coverage only.
3. **Tool chrome family** — OpsHome back chip, cell name, role, same 44px tap. TimeTrack T-nav is the pattern; **M2 (2026-08-19):** 5S/MOM/FTQ floor `dist/` headers aligned (redo-ok shells).
4. **H6 parked:** 5S/MOM/FTQ consume **approved** PlaceTree only.
5. **Informative without staring:** map heat + one toast on layer switch (done); TimeTrack halo (S1); OpsHome should not require reading a paragraph to know “capture next vs approve next.”

## Do not

- Bind `:8768` · mix Demo vs Real Test · rewrite TT formulas · polish FTQ/5S/MOM unless asked · Training Portal / CellHealth until named.

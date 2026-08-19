# OpsHub changelog

**Surface:** OpsHub floor map (`:8770`) · **Version types:** `demo` | `pilot` | `keep`

Cluster versions (other surfaces): TimeTrack **v4.2.4 keep** · 5S / MOM / FTQ = redo-ok demos.

## 0.9.3 · demo · 2026-08-19

- M1: crop **one sentence** (`#area-dir-hint`) from PlaceTree + stdwork bag + pulse (issues/5S). No WACT/TAKT math. Spec `plan/OPSHOME_CELL_SENTENCE_M1.md`.

## 0.9.2 · demo · 2026-08-19

- H5: WTL/Admin approve or reject TimeTrack-proposed stations. Approved nodes paint the crop; operator/tech never see drafts. PlaceTree stays per workspaceId (no demo leak).

## 0.9.1 · demo · 2026-08-19

- Report bug writes AppHub ledger `opshub-floor` and **opens AppHub bugs** (`:8767/?bugs=1&app=opshub-floor`). No Console / Arch Map link on OpsHome.
- AppHub registry includes OpsHub Floor so bugs filter/list/advance work later.
- H4: TimeTrack TMO add/rename cell stations → PlaceTree.v1 on active workspaceId (postMessage + returnUrl + cookie bridge). Timer math unchanged.

## 0.9.0 · demo · 2026-08-19

- W1: four tester demo slots A–D + Real Test; header Demo rack; PlaceTree per workspace.
- W2: map chip label **TimeTrack** (layer id `stdwork` unchanged).
- W3: TimeTrack `stdwork.snapshot` facts stamp `workspaceId`; OpsHub stores on that bag.
- W4: TMO draft / WTL approve / tech-after-approve; seed WTL + Tech; Demo C five ASM cells.
- W5: visible `v0.9.0 · demo`; Report bug → AppHub `:8767` ingest (`opshub-floor`); Console URL `:8768/console/` (never bind).

## Pointers

- Workspace law: `data-model/plant-workspace.v1.md`
- PlantFact: `data-model/plant-context.v1.md`
- Bugs: `products/apphub/report-bug/MODULE.md`

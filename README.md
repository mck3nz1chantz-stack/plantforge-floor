# plantforge-floor

Recovery snapshot for **OpsHome** (plant map) + redo-ok tray shells.

| Surface | Local | Port |
|---------|--------|------|
| OpsHub floor | `ops-hub/` | `:8770` |
| 5S floor dist | `5s-dist/` | `:5175` |
| M.O.M. floor dist | `moms-dist/` | `:5176` |
| FTQ floor dist | `ftq-dist/` | `:5177` |
| TimeTrack **keep** | **not here** — [TimeTrack-App](https://github.com/mck3nz1chantz-stack/TimeTrack-App) | `:8771` |

Do **not** overwrite GitHub `5s-anchor` (TypeScript source) with `5s-dist/`. That dist is the shop-floor demo shell.

Never bind `:8768` (Architecture Map).

## Restore onto a Mac

```bash
# OpsHub
cp -R ops-hub ~/ChantzMedia/ChantzMediaLauncher/products/plantforge/

# Tray dist (served by Open OpsHub Floor Map.command)
cp -R 5s-dist/.   ~/ChantzMedia/ChantzMediaProjects/5SAnchor/dist/
cp -R moms-dist/. ~/ChantzMedia/ChantzMediaProjects/MomsApp/dist/
cp -R ftq-dist/.  ~/ChantzMedia/ChantzMediaProjects/FtqApp/dist/
```

Open `ops-hub/Open OpsHub Floor Map.command`. Hard-refresh `:8770`.

Launcher program docs (STATUS, contracts) live in **ChantzMediaLauncher** (private) under `products/plantforge/`.

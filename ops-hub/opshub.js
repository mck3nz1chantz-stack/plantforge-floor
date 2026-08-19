/**
 * OpsHub — area-first shop map home base
 * Layout image + solidify-able cell polygons (trace / dots)
 * Workspaces: multiple demos (default) + clearly labeled Real Test
 * Spec: products/plantforge/data-model/plant-workspace.v1.md
 */
(function () {
  "use strict";

  const LEGACY_LAYOUT_KEY = "opshub_plant_layout_v1";
  const REGISTRY_KEY = "opshub_workspace_registry_v1";
  const REAL_TEST_ID = "real-test";
  const DEFAULT_DEMO_ID = "demo-golden-asm05";
  /** W1 tester rack — ensure these four demos exist; do not wipe extra custom demos. */
  const TESTER_SLOTS = [
    {
      slot: "A",
      id: DEFAULT_DEMO_ID,
      label: "Demo A · ASM05",
      golden: true,
    },
    {
      slot: "B",
      id: "demo-b-empty",
      label: "Demo B · empty",
      golden: false,
    },
    {
      slot: "C",
      id: "demo-c-wtl",
      label: "Demo C · WTL five cells",
      golden: false,
    },
    {
      slot: "D",
      id: "demo-d-sandbox",
      label: "Demo D · copy-sandbox",
      golden: false,
    },
  ];
  const LAST_EXPORT_KEY = "opshub_last_export_v1";
  const OPSHUB_VERSION = "0.9.3";
  const OPSHUB_VERSION_KIND = "demo";
  const APPHUB_INGEST_URL = "http://127.0.0.1:8767/api/bugs/ingest";
  const APPHUB_BUGS_URL = "http://127.0.0.1:8767/?bugs=1&app=opshub-floor";
  const DEFAULT_FLOOR = "assets/Mockshopfloorlayout.jpg";
  /**
   * Local TimeTrack over HTTP (v4.2.2). Browsers block file:// opens from http OpsHub.
   * Serve TimeTrack folder on :8771 (Open OpsHub Floor Map.command).
   * Override: localStorage opshub_timetrack_url
   * Cloud fallback: https://timetrack-eve.pages.dev/
   */
  const DEFAULT_TIMETRACK_URL =
    "http://127.0.0.1:8771/TimeTrackv4.html";
  const TIMETRACK_CLOUD_URL = "https://timetrack-eve.pages.dev/";
  const TOOL_PROBE = {
    timetrack: "http://127.0.0.1:8771/TimeTrackv4.html",
    "5s-anchor": "http://127.0.0.1:5175/",
    "moms-app": "http://127.0.0.1:5176/",
    "ftq-app": "http://127.0.0.1:5177/",
  };
  const SESSION_KEY = "plantforge.session.v1";
  const LAST_USER_KEY = "opshub_last_user_id_v1";
  /** O1: last area of expertise per user — localStorage `opshub_last_area_v1` */
  const LAST_AREA_KEY = "opshub_last_area_v1";
  /** O2: active map filter / layer id — sessionStorage `opshub_map_layer_v1` */
  const MAP_LAYER_KEY = "opshub_map_layer_v1";
  /**
   * O3: optional MapLayer.v1 fixture per layer — localStorage
   * `opshub_map_layer_feed_{layerId}_v1`
   */
  const MAP_LAYER_FEED_PREFIX = "opshub_map_layer_feed_";
  const MAP_LAYER_FEED_SUFFIX = "_v1";
  /**
   * O5: how unassigned cells paint for role scope — localStorage
   * `opshub_map_scope_mode_v1` = `dim` | `hide` (default dim; hide still keeps layout via admin)
   */
  const MAP_SCOPE_MODE_KEY = "opshub_map_scope_mode_v1";
  /** Desk demos only: open tools in a new tab (postMessage opener). Default = same-tab (Perspective analog). */
  const OPEN_NEW_TAB_KEY = "opshub_open_tools_in_new_tab";
  /** Z2 light: this device is locked to a cell crop — localStorage `opshub_device_cell_v1` */
  const DEVICE_CELL_KEY = "opshub_device_cell_v1";
  /**
   * H0: PlaceTree.v1 seed (ASM05). Not a shared DB — fixture + localStorage overlay later (H5).
   * Roles stay Admin · WTL · TMO · Operator.
   */
  const PLACE_TREE_ASM05 = {
    schema: "PlaceTree.v1",
    areaId: "cell-asm05",
    areaLabel: "ASM05",
    stations: [
      {
        stationId: "st-vista",
        stationLabel: "Vista",
        status: "approved",
        proposedBy: "user-kenzi",
        approvedBy: "user-wtl",
        methods: [
          { methodId: "m-vista-build", methodLabel: "Vista build", source: "timetrack" },
          { methodId: "m-vista-pack", methodLabel: "Vista pack", source: "timetrack" },
        ],
      },
      {
        stationId: "st-open-supports",
        stationLabel: "Open Supports",
        status: "approved",
        proposedBy: "user-kenzi",
        approvedBy: "user-wtl",
        methods: [],
      },
      {
        stationId: "st-eames",
        stationLabel: "Eames",
        status: "approved",
        proposedBy: "user-kenzi",
        approvedBy: "user-wtl",
        methods: [],
      },
      {
        stationId: "st-misc",
        stationLabel: "Misc",
        status: "approved",
        proposedBy: "user-kenzi",
        approvedBy: "user-wtl",
        methods: [],
      },
    ],
  };
  const PLACE_TREE_KEY_PREFIX = "opshub_place_tree_";
  const LEGACY_PLACE_TREE_ASM05 = "opshub_place_tree_ASM05_v1";

  /** @type {Map<string, object>} */
  const placeTreeByArea = new Map();

  function placeTreeForCell(cell) {
    if (!cell) return null;
    const stored =
      placeTreeByArea.get(cell.id) ||
      placeTreeByArea.get(cell.name) ||
      placeTreeByArea.get(String(cell.name || "").toUpperCase());
    return stored || null;
  }

  const DEFAULT_STATION_SLOTS = [
    { x: 28, y: 30 },
    { x: 72, y: 30 },
    { x: 28, y: 70 },
    { x: 72, y: 70 },
  ];

  function canApprovePlaceStations(cell) {
    if (!isSignedIn() || !session) return false;
    const r = sessionRoleId();
    if (r === "admin") return true;
    if (r === "wtl") return !cell || cellAssignedToSession(cell);
    return false;
  }

  function stationVisibleOnCrop(st) {
    if (!st || st.status === "rejected") return false;
    const r = sessionRoleId();
    if (r === "operator" || r === "tech" || r === "guest") {
      return st.status === "approved";
    }
    return true;
  }

  /** Directory stations: PlaceTree approved/proposed first; staffing St.1/St.2 only as fallback. */
  function directoryStationsForCell(cell) {
    const tree = placeTreeForCell(cell);
    if (tree && Array.isArray(tree.stations) && tree.stations.length) {
      return tree.stations
        .filter((s) => stationVisibleOnCrop(s))
        .map((s, i) => {
          const slot = DEFAULT_STATION_SLOTS[i % DEFAULT_STATION_SLOTS.length];
          return {
            stationId: s.stationId,
            stationLabel: s.stationLabel,
            status: s.status || "approved",
            methods: Array.isArray(s.methods) ? s.methods : [],
            x: slot.x,
            y: slot.y,
          };
        });
    }
    return (cell && cell.stations ? cell.stations : []).map((s, i) => {
      const slot = DEFAULT_STATION_SLOTS[i % DEFAULT_STATION_SLOTS.length];
      return {
        stationId: s.id,
        stationLabel: s.name,
        status: "approved",
        methods: [],
        x: slot.x,
        y: slot.y,
      };
    });
  }

  function persistPlaceTree(tree) {
    if (!tree || tree.schema !== "PlaceTree.v1") return;
    const wsId = registry && registry.activeId;
    if (!wsId) return;
    const area = tree.areaLabel || tree.areaId || "cell";
    const bag = dumpPlaceTrees(wsId);
    bag[area] = tree;
    writePlaceTrees(wsId, bag);
    loadPlaceTreesForWorkspace(wsId);
  }

  function mutatePlaceStation(cell, stationId, status) {
    const tree = placeTreeForCell(cell);
    if (!tree || !Array.isArray(tree.stations)) {
      toast("No PlaceTree for this cell");
      return false;
    }
    if (!canApprovePlaceStations(cell)) {
      toast("WTL or Admin must approve stations");
      return false;
    }
    const s = tree.stations.find(
      (x) =>
        x &&
        (x.stationId === stationId ||
          String(x.stationLabel).toLowerCase() === String(stationId).toLowerCase())
    );
    if (!s) {
      toast("Station not found");
      return false;
    }
    s.status = status;
    if (status === "approved") {
      s.approvedBy = session?.userId || session?.displayName || "wtl";
      s.approvedAt = new Date().toISOString();
    }
    if (status === "rejected") {
      s.rejectedBy = session?.userId || session?.displayName || "wtl";
      s.rejectedAt = new Date().toISOString();
    }
    persistPlaceTree(tree);
    return s;
  }

  function approvePlaceStation(cell, stationId) {
    const s = mutatePlaceStation(cell, stationId, "approved");
    if (!s) return;
    toast(`WTL approved ${s.stationLabel} — on crop for all roles`);
    renderAreaDirectory(cell);
    if (navView === "station") {
      const next = findDirectoryStation(cell, s.stationId);
      if (next) renderStationPage(cell, next);
    }
  }

  function rejectPlaceStation(cell, stationId) {
    const s = mutatePlaceStation(cell, stationId, "rejected");
    if (!s) return;
    toast(`Rejected ${s.stationLabel} — not on crop`);
    renderAreaDirectory(cell);
    if (navView === "station") {
      showView("area");
      mapDepth = "area";
    }
  }

  function findDirectoryStation(cell, stationKey) {
    if (!stationKey) return null;
    const key = String(stationKey);
    return (
      directoryStationsForCell(cell).find(
        (s) =>
          s.stationId === key ||
          String(s.stationLabel).toLowerCase() === key.toLowerCase()
      ) || null
    );
  }

  /**
   * MapLayerRegistry.v1 (subset for shell chips) — SSOT prose in data-model/map-layer.v1.md
   * Switching layerId must never clear place lock or session.
   * O3: primarySourceKey drives loadMapLayer adapters.
   */
  const MAP_LAYER_REGISTRY = {
    schema: "MapLayerRegistry.v1",
    version: 1,
    defaultLayerId: "layout",
    mvpLayerIds: ["layout", "5s", "operator", "issues"],
    layers: [
      {
        id: "layout",
        label: "Layout",
        shortLabel: "Map",
        order: 0,
        enabled: true,
        mvp: true,
        primarySourceKey: "opshub.geometry",
        paintMode: "neutral",
        nodeGrain: "cell",
        defaultOpenAppId: null,
        emptyCopy: "Neutral layout — no heat",
        statuses: [{ key: "neutral", label: "Cell outline", color: "#3dba7a" }],
      },
      {
        id: "5s",
        label: "5S",
        shortLabel: "5S",
        order: 1,
        enabled: true,
        mvp: true,
        primarySourceKey: "5s.stationAudit",
        paintMode: "heat",
        nodeGrain: "station",
        fallbackGrain: "cell",
        defaultOpenAppId: "5s-anchor",
        emptyCopy: "No 5S audit data for this area yet",
        statuses: [
          { key: "complete", label: "Audit complete", color: "#2f9e44" },
          { key: "partial", label: "In progress", color: "#f59f00" },
          { key: "absent", label: "Not done", color: "#e03131" },
          { key: "unknown", label: "No data", color: "#868e96" },
        ],
      },
      {
        id: "operator",
        label: "Operator",
        shortLabel: "Staff",
        order: 2,
        enabled: true,
        mvp: true,
        primarySourceKey: "staff.placement",
        paintMode: "heat",
        nodeGrain: "station",
        fallbackGrain: "cell",
        defaultOpenAppId: null,
        emptyCopy: "No staffing placement for this area",
        statuses: [
          { key: "full", label: "Seats filled", color: "#2f9e44" },
          { key: "partial", label: "Partial fill", color: "#f59f00" },
          { key: "gap", label: "Open seats", color: "#e03131" },
          { key: "surplus", label: "Over staffed", color: "#7048e8" },
          { key: "unknown", label: "No data", color: "#868e96" },
        ],
      },
      {
        id: "issues",
        label: "Issues",
        shortLabel: "MOM",
        order: 3,
        enabled: true,
        mvp: true,
        primarySourceKey: "mom.openIssues",
        paintMode: "heat",
        nodeGrain: "station",
        fallbackGrain: "cell",
        defaultOpenAppId: "moms-app",
        emptyCopy: "No open issues in this area",
        statuses: [
          { key: "clear", label: "No open issues", color: "#2f9e44" },
          { key: "low", label: "Low severity", color: "#f59f00" },
          { key: "high", label: "High / critical", color: "#e03131" },
          { key: "unknown", label: "No data", color: "#868e96" },
        ],
      },
      {
        id: "stdwork",
        label: "TimeTrack",
        shortLabel: "TT",
        order: 4,
        enabled: true,
        mvp: false,
        primarySourceKey: "timetrack.studyStatus",
        paintMode: "heat",
        nodeGrain: "station",
        fallbackGrain: "cell",
        defaultOpenAppId: "timetrack",
        emptyCopy: "No TimeTrack study status for this area",
        statuses: [
          { key: "complete", label: "Study complete", color: "#2f9e44" },
          { key: "missing", label: "Study missing", color: "#e03131" },
          { key: "stale", label: "Study stale", color: "#f59f00" },
          { key: "unknown", label: "No data", color: "#868e96" },
        ],
      },
    ],
  };

  /** @type {null | { schema: string, userId: string, displayName: string, role: string, assignedCellLabels: string[], allCells?: boolean, guest?: boolean, mock?: boolean, signedInAt?: string }} */
  let session = null;
  /** @type {{ schema: string, users: Array }} */
  let roster = null;
  let pendingLoginUserId = null;
  /**
   * O1 place lock — active area of expertise (cell id + label).
   * Survives hub ↔ map until Change area or sign-out. Not cleared by navigateBack alone.
   * @type {string | null}
   */
  let expertiseCellId = null;
  /** @type {string | null} */
  let expertiseCellLabel = null;
  /** O2 active map layer id (paint lens only) */
  let activeMapLayerId = MAP_LAYER_REGISTRY.defaultLayerId;
  /**
   * O3: last MapLayer.v1 from loadMapLayer (in-memory cache for paint)
   * @type {null | object}
   */
  let activeMapLayerFeed = null;
  /**
   * Map depth: area (plant overview) | zoom (cell crop = directory) | stations
   * Independent of place lock — filter/layer switch never clears this or expertise.
   * @type {"area" | "zoom" | "stations"}
   */
  let mapDepth = "area";
  /** @type {string | null} focused station id on station map */
  let focusStationId = null;

  function defaultRoster() {
    return {
      schema: "PlantRoster.v1",
      users: [
        {
          id: "user-admin",
          displayName: "Admin Demo",
          pin: "0000",
          role: "admin",
          allCells: true,
          cellLabels: [],
        },
        {
          id: "user-tmo-kenzi",
          displayName: "Kenzi",
          pin: "0000",
          role: "tmo",
          allCells: false,
          cellLabels: ["ASM05", "ASM55"],
        },
        {
          id: "user-tmo-alex",
          displayName: "Alex",
          pin: "0000",
          role: "tmo",
          allCells: false,
          cellLabels: ["ASM55"],
        },
        {
          id: "user-op-demo",
          displayName: "Op Demo",
          pin: "0000",
          role: "operator",
          allCells: false,
          cellLabels: ["ASM05"],
        },
        {
          id: "user-wtl",
          displayName: "WTL Demo",
          pin: "0000",
          role: "wtl",
          allCells: false,
          cellLabels: ["ASM02", "ASM05", "ASM07", "ASM11", "ASM55"],
        },
        {
          id: "user-tech",
          displayName: "Tech Demo",
          pin: "0000",
          role: "tech",
          allCells: false,
          cellLabels: ["ASM02", "ASM05", "ASM07", "ASM11", "ASM55"],
        },
      ],
    };
  }

  const ROSTER_SEED_EXTRAS = [
    {
      id: "user-wtl",
      displayName: "WTL Demo",
      pin: "0000",
      role: "wtl",
      allCells: false,
      cellLabels: ["ASM02", "ASM05", "ASM07", "ASM11", "ASM55"],
    },
    {
      id: "user-tech",
      displayName: "Tech Demo",
      pin: "0000",
      role: "tech",
      allCells: false,
      cellLabels: ["ASM02", "ASM05", "ASM07", "ASM11", "ASM55"],
    },
  ];

  function migrateRosterUsers(data) {
    if (!data || !Array.isArray(data.users)) return false;
    let touched = false;
    ROSTER_SEED_EXTRAS.forEach((seed) => {
      if (!data.users.some((u) => u && u.id === seed.id)) {
        data.users.push(JSON.parse(JSON.stringify(seed)));
        touched = true;
      }
    });
    const wtl = data.users.find((u) => u && u.id === "user-wtl");
    if (wtl) {
      const need = ["ASM02", "ASM05", "ASM07", "ASM11", "ASM55"];
      wtl.cellLabels = Array.from(
        new Set([...(wtl.cellLabels || []), ...need])
      );
      wtl.role = "wtl";
      wtl.allCells = false;
      touched = true;
    }
    return touched;
  }

  function rosterKey() {
    try {
      ensureRegistry();
      return `opshub_ws_${registry.activeId}_roster_v1`;
    } catch (_) {
      return "opshub_ws_demo_roster_v1";
    }
  }

  function loadRoster() {
    try {
      const raw = localStorage.getItem(rosterKey());
      if (raw) {
        const data = JSON.parse(raw);
        if (data && Array.isArray(data.users) && data.users.length) {
          // Pilot: keep every mock PIN as 0000 so nobody memorizes per-user codes
          let touched = false;
          data.users.forEach((u) => {
            if (u && String(u.pin) !== "0000") {
              u.pin = "0000";
              touched = true;
            }
          });
          roster = data;
          if (migrateRosterUsers(roster)) touched = true;
          if (touched) {
            try {
              localStorage.setItem(rosterKey(), JSON.stringify(roster));
            } catch (_) {}
          }
          return roster;
        }
      }
    } catch (_) {}
    // D4: Real Test never seeds Kenzi/Alex fiction — only a bootstrap Admin for settings
    try {
      if (typeof isRealTest === "function" && isRealTest()) {
        roster = {
          schema: "PlantRoster.v1",
          users: [
            {
              id: "user-admin",
              displayName: "Admin Demo",
              pin: "0000",
              role: "admin",
              allCells: true,
              cellLabels: [],
            },
          ],
        };
        try {
          localStorage.setItem(rosterKey(), JSON.stringify(roster));
        } catch (_) {}
        return roster;
      }
    } catch (_) {}
    roster = defaultRoster();
    try {
      localStorage.setItem(rosterKey(), JSON.stringify(roster));
    } catch (_) {}
    return roster;
  }

  function saveRoster() {
    if (!roster) roster = { schema: "PlantRoster.v1", users: [] };
    roster.schema = "PlantRoster.v1";
    roster.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(rosterKey(), JSON.stringify(roster));
    } catch (_) {}
    return roster;
  }

  // ── Auth E: PlantNotification.v1 inbox (per workspace) ──
  function notifKey() {
    try {
      ensureRegistry();
      return `opshub_ws_${registry.activeId}_notif_v1`;
    } catch (_) {
      return "opshub_ws_demo_notif_v1";
    }
  }

  function loadNotifBag() {
    try {
      const raw = localStorage.getItem(notifKey());
      if (raw) {
        const data = JSON.parse(raw);
        if (data && Array.isArray(data.items)) return data;
      }
    } catch (_) {}
    return { schema: "PlantNotifBag.v1", items: [] };
  }

  function saveNotifBag(bag) {
    try {
      localStorage.setItem(
        notifKey(),
        JSON.stringify(
          bag || { schema: "PlantNotifBag.v1", items: [] }
        )
      );
    } catch (_) {}
  }

  function newNotifId() {
    return `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  /**
   * Push a notification for assignees of a cell (TMO+).
   * @param {{ type?: string, cellId?: string|null, cellLabel?: string, title: string, body?: string, href?: string|null }} partial
   */
  function pushPlantNotification(partial) {
    if (!partial || !partial.title) return null;
    const bag = loadNotifBag();
    const item = {
      schema: "PlantNotification.v1",
      id: newNotifId(),
      type: partial.type || "info",
      cellId: partial.cellId || null,
      cellLabel: partial.cellLabel || null,
      title: partial.title,
      body: partial.body || "",
      createdAt: new Date().toISOString(),
      readBy: [],
      href: partial.href || null,
    };
    bag.items.unshift(item);
    // Cap inbox size for pilot
    if (bag.items.length > 80) bag.items = bag.items.slice(0, 80);
    saveNotifBag(bag);
    renderNotifChrome();
    return item;
  }

  function notifVisibleToSession(item) {
    if (!isSignedIn() || !item) return false;
    if (session.guest && session.role === "operator") {
      // Guests see only access-request feedback later; hide plant TMO inbox
      return false;
    }
    if (session.allCells || session.role === "admin") return true;
    const labels = (session.assignedCellLabels || []).map((x) =>
      String(x).toUpperCase()
    );
    if (!item.cellLabel) return true; // plant-wide
    const cell = String(item.cellLabel).toUpperCase();
    return labels.some(
      (L) => cell === L || cell.includes(L) || L.includes(cell)
    );
  }

  function unreadNotifCount() {
    if (!isSignedIn()) return 0;
    const bag = loadNotifBag();
    const uid = session.userId;
    return bag.items.filter((n) => {
      if (!notifVisibleToSession(n)) return false;
      return !(n.readBy || []).includes(uid);
    }).length;
  }

  function markNotifRead(id) {
    if (!isSignedIn()) return;
    const bag = loadNotifBag();
    const uid = session.userId;
    bag.items.forEach((n) => {
      if (n.id === id) {
        n.readBy = n.readBy || [];
        if (!n.readBy.includes(uid)) n.readBy.push(uid);
      }
    });
    saveNotifBag(bag);
    renderNotifChrome();
    renderNotifList();
  }

  function markAllNotifsRead() {
    if (!isSignedIn()) return;
    const bag = loadNotifBag();
    const uid = session.userId;
    bag.items.forEach((n) => {
      if (!notifVisibleToSession(n)) return;
      n.readBy = n.readBy || [];
      if (!n.readBy.includes(uid)) n.readBy.push(uid);
    });
    saveNotifBag(bag);
    renderNotifChrome();
    renderNotifList();
    toast("All notifications marked read");
  }

  function clearAllNotifs() {
    if (!confirm("Clear all notifications for this workspace?")) return;
    saveNotifBag({ schema: "PlantNotifBag.v1", items: [] });
    renderNotifChrome();
    renderNotifList();
    toast("Notifications cleared");
  }

  function seedDemoNotifications() {
    const bag = loadNotifBag();
    if (bag.items && bag.items.length) {
      toast("Inbox already has items — clear first to re-seed");
      return;
    }
    pushPlantNotification({
      type: "mom.issue.opened",
      cellLabel: "ASM05",
      cellId: "cell-asm05",
      title: "New open issue on ASM05",
      body: "Demo: operator reported scratched part — needs TMO root cause.",
      href: "?cell=ASM05&view=hub",
    });
    pushPlantNotification({
      type: "access.requested",
      cellLabel: "ASM05",
      cellId: "cell-asm05",
      title: "Collab access requested · 5S",
      body: "Op Demo requested to join 5S audit team on ASM05.",
      href: "?cell=ASM05&view=hub",
    });
    pushPlantNotification({
      type: "staff.short",
      cellLabel: "ASM55",
      cellId: "cell-asm55",
      title: "Staffing short on ASM55",
      body: "Demo: available ops below ops needed for shift start.",
      href: "?cell=ASM55&view=hub",
    });
    toast("Demo notifications seeded");
  }

  function renderNotifChrome() {
    const btn = $("btn-notif");
    const badge = $("notif-badge");
    if (!btn) return;
    if (!isSignedIn() || session.guest) {
      btn.hidden = true;
      return;
    }
    btn.hidden = false;
    const n = unreadNotifCount();
    if (badge) {
      if (n > 0) {
        badge.hidden = false;
        badge.textContent = n > 9 ? "9+" : String(n);
      } else {
        badge.hidden = true;
        badge.textContent = "0";
      }
    }
    btn.title = n ? `${n} unread notification${n === 1 ? "" : "s"}` : "Notifications";
  }

  function renderNotifList() {
    const list = $("notif-list");
    if (!list) return;
    const bag = loadNotifBag();
    const items = bag.items.filter(notifVisibleToSession);
    if (!items.length) {
      list.innerHTML =
        '<p class="notif-empty">No notifications for your cells. Seed demo notifs or wait for M.O.M. / collab events.</p>';
      return;
    }
    const uid = session && session.userId;
    list.innerHTML = items
      .map((n) => {
        const unread = uid && !(n.readBy || []).includes(uid);
        const when = n.createdAt
          ? new Date(n.createdAt).toLocaleString()
          : "";
        return `<button type="button" class="notif-item${
          unread ? " unread" : ""
        }" data-notif-id="${escapeHtml(n.id)}" role="listitem">
          <p class="notif-item-title">${escapeHtml(n.title)}</p>
          <p class="notif-item-body">${escapeHtml(n.body || "")}</p>
          <p class="notif-item-meta">${escapeHtml(
            [n.cellLabel, n.type, when].filter(Boolean).join(" · ")
          )}</p>
        </button>`;
      })
      .join("");
    list.querySelectorAll("[data-notif-id]").forEach((el) => {
      el.addEventListener("click", () => {
        const id = el.getAttribute("data-notif-id");
        const item = bag.items.find((x) => x.id === id);
        markNotifRead(id);
        closeNotifDrawer();
        if (item && item.cellLabel) {
          const cell = findCellForExpertiseLabel(item.cellLabel, item.cellId);
          if (cell && canAccessCell(cell)) {
            openCell(cell.id);
            if (item.type && String(item.type).startsWith("mom")) {
              setTimeout(() => openTool("moms-app", cell), 120);
            } else if (item.type === "access.requested") {
              setTimeout(() => openTool("5s-anchor", cell), 120);
            }
            return;
          }
          toast(`Not assigned to ${item.cellLabel}`);
        }
      });
    });
  }

  function openNotifDrawer() {
    const drawer = $("notif-drawer");
    if (!drawer) return;
    drawer.hidden = false;
    $("btn-notif")?.setAttribute("aria-expanded", "true");
    renderNotifList();
  }

  function closeNotifDrawer() {
    const drawer = $("notif-drawer");
    if (!drawer) return;
    drawer.hidden = true;
    $("btn-notif")?.setAttribute("aria-expanded", "false");
  }

  function requestCollabAccess(cell) {
    if (!isSignedIn() || !cell) return;
    pushPlantNotification({
      type: "access.requested",
      cellId: cell.id,
      cellLabel: cell.name,
      title: `Collab access · ${cell.name}`,
      body: `${session.displayName} (${session.role}) requested collaborative access (5S / area tools).`,
      href: `?cell=${encodeURIComponent(cell.name)}&view=hub`,
    });
    toast("Request sent to TMO+ on this cell");
  }

  // ── Auth D: People editor state ──
  let peopleEditId = null;

  function renderPeoplePanel() {
    const list = $("people-list");
    if (!list) return;
    loadRoster();
    if (!roster.users.length) {
      list.innerHTML =
        '<li class="help" style="border:0">No people yet. Add a person or Reset demo roster (Demo workspaces only).</li>';
    } else {
      list.innerHTML = roster.users
        .map((u) => {
          const cells = u.allCells
            ? "all cells"
            : (u.cellLabels || []).join(", ") || "no cells";
          return `<li class="people-list-item">
            <div class="people-list-main">
              <span class="people-list-name">${escapeHtml(u.displayName)}</span>
              <span class="people-list-meta">${escapeHtml(
                String(u.role).toUpperCase()
              )} · ${escapeHtml(cells)}</span>
            </div>
            <button type="button" class="btn" data-people-edit="${escapeHtml(
              u.id
            )}" style="min-height:40px">Edit</button>
          </li>`;
        })
        .join("");
      list.querySelectorAll("[data-people-edit]").forEach((btn) => {
        btn.addEventListener("click", () =>
          openPeopleEditor(btn.getAttribute("data-people-edit"))
        );
      });
    }
  }

  function openPeopleEditor(userId) {
    peopleEditId = userId || null;
    const editor = $("people-editor");
    if (!editor) return;
    editor.hidden = false;
    const title = $("people-editor-title");
    const nameEl = $("people-name");
    const roleEl = $("people-role");
    const pinEl = $("people-pin");
    const allEl = $("people-all-cells");
    const delBtn = $("btn-people-delete");
    let user = null;
    if (userId) {
      user = (roster.users || []).find((u) => u.id === userId) || null;
    }
    if (title) title.textContent = user ? `Edit · ${user.displayName}` : "Add person";
    if (nameEl) nameEl.value = user ? user.displayName : "";
    if (roleEl) roleEl.value = user ? user.role : "tmo";
    if (pinEl) pinEl.value = user ? user.pin || "0000" : "0000";
    if (allEl) allEl.checked = !!(user && (user.allCells || user.role === "admin"));
    if (delBtn) delBtn.hidden = !user;
    renderPeopleCellCheckboxes(user ? user.cellLabels || [] : []);
    if (allEl) {
      const fs = $("people-cells-fieldset");
      if (fs) fs.hidden = !!allEl.checked;
    }
  }

  function renderPeopleCellCheckboxes(selectedLabels) {
    const root = $("people-cells-checkboxes");
    if (!root) return;
    const selected = new Set(
      (selectedLabels || []).map((x) => String(x).toUpperCase())
    );
    const cells = (layout.cells || []).slice();
    if (!cells.length) {
      root.innerHTML =
        '<p class="help">No map cells yet — load golden path or define cells first.</p>';
      return;
    }
    root.innerHTML = cells
      .map((c) => {
        const checked = selected.has(String(c.name).toUpperCase())
          ? "checked"
          : "";
        return `<label><input type="checkbox" data-cell-label="${escapeHtml(
          c.name
        )}" ${checked} /> ${escapeHtml(c.name)}</label>`;
      })
      .join("");
  }

  function closePeopleEditor() {
    peopleEditId = null;
    const editor = $("people-editor");
    if (editor) editor.hidden = true;
  }

  function savePeopleEditor() {
    const name = ($("people-name")?.value || "").trim();
    if (!name) {
      toast("Name required");
      return;
    }
    const role = $("people-role")?.value || "operator";
    const pin = ($("people-pin")?.value || "0000").trim() || "0000";
    const allCells =
      !!$("people-all-cells")?.checked || role === "admin";
    const labels = [];
    if (!allCells) {
      document
        .querySelectorAll("#people-cells-checkboxes input[data-cell-label]:checked")
        .forEach((inp) => {
          labels.push(inp.getAttribute("data-cell-label"));
        });
    }
    loadRoster();
    if (peopleEditId) {
      const u = roster.users.find((x) => x.id === peopleEditId);
      if (!u) {
        toast("User not found");
        return;
      }
      u.displayName = name;
      u.role = role;
      u.pin = pin;
      u.allCells = allCells;
      u.cellLabels = allCells ? [] : labels;
    } else {
      roster.users.push({
        id: `user-${Date.now().toString(36)}`,
        displayName: name,
        pin,
        role,
        allCells,
        cellLabels: allCells ? [] : labels,
      });
    }
    saveRoster();
    closePeopleEditor();
    renderPeoplePanel();
    renderLoginList();
    toast(`Saved ${name} · re-sign-in to apply map scope`);
  }

  function deletePeopleEditor() {
    if (!peopleEditId) return;
    const u = roster.users.find((x) => x.id === peopleEditId);
    if (!u) return;
    if (!confirm(`Delete ${u.displayName} from roster?`)) return;
    roster.users = roster.users.filter((x) => x.id !== peopleEditId);
    saveRoster();
    closePeopleEditor();
    renderPeoplePanel();
    renderLoginList();
    toast("Person removed");
  }

  function seedDemoRosterFromAdmin() {
    if (isRealTest()) {
      toast("Real Test never auto-seeds fiction roster — add people manually");
      return;
    }
    if (
      !confirm(
        "Reset demo roster to default (Admin, Kenzi, Alex, Op Demo)? Existing people in this workspace will be replaced."
      )
    ) {
      return;
    }
    roster = defaultRoster();
    saveRoster();
    closePeopleEditor();
    renderPeoplePanel();
    renderLoginList();
    toast("Demo roster restored");
  }

  function loadSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) {
        session = null;
        return null;
      }
      const data = JSON.parse(raw);
      if (data && data.userId && data.role) {
        session = data;
        return session;
      }
    } catch (_) {}
    session = null;
    return null;
  }

  function saveSession(s) {
    session = s;
    try {
      if (s) sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
      else sessionStorage.removeItem(SESSION_KEY);
    } catch (_) {}
  }

  function isSignedIn() {
    return !!(session && session.userId);
  }

  function sessionRoleId() {
    return String(session?.role || "").toLowerCase();
  }

  function outlineStatusOf(cell) {
    if (!cell) return "draft";
    if (cell.outlineStatus === "draft" || cell.outlineStatus === "approved") {
      return cell.outlineStatus;
    }
    return cell.solidified ? "approved" : "draft";
  }

  function cellAssignedToSession(cell) {
    if (!cell || !session) return false;
    if (hasAllCellsAccess()) return true;
    const labels = session.assignedCellLabels || [];
    const key = normalizeCellKey(cell.name);
    return labels.some((l) => normalizeCellKey(l) === key);
  }

  function canDraftOutline(cell) {
    if (!isSignedIn() || !session) return false;
    const r = sessionRoleId();
    if (r === "operator") return false;
    if (r === "admin" || session.allCells) return true;
    if (r === "tmo" || r === "wtl") return !cell || cellAssignedToSession(cell);
    if (r === "tech") {
      return !!(cell && outlineStatusOf(cell) === "approved" && cellAssignedToSession(cell));
    }
    return false;
  }

  function canApproveOutline(cell) {
    if (!isSignedIn() || !session) return false;
    const r = sessionRoleId();
    if (r === "admin") return true;
    if (r === "wtl") return !!(cell && cellAssignedToSession(cell));
    return false;
  }

  function canEditOutlines() {
    if (!isSignedIn() || !session) return false;
    const r = sessionRoleId();
    if (r === "operator") return false;
    return (
      r === "admin" ||
      r === "tmo" ||
      r === "wtl" ||
      r === "tech" ||
      !!session.allCells
    );
  }

  function techMayUseCell(cell) {
    if (!cell) return false;
    if (sessionRoleId() !== "tech") return true;
    return outlineStatusOf(cell) === "approved";
  }

  function isAdminSession() {
    return isSignedIn() && session.role === "admin";
  }

  /** Full-plant roam (admin / allCells / guest kiosk) — no forced area pick. */
  function hasAllCellsAccess() {
    if (!isSignedIn()) return false;
    if (session.allCells || session.role === "admin") return true;
    if (session.guest) return true;
    return false;
  }

  /** Roles with assigned cells must pick expertise before free plant roam. */
  function needsForcedAreaPick() {
    if (!isSignedIn()) return false;
    if (hasAllCellsAccess()) return false;
    const labels = session.assignedCellLabels || [];
    if (!labels.length) return false;
    return !expertiseCellId && !expertiseCellLabel;
  }

  function loadLastAreaBag() {
    try {
      const raw = localStorage.getItem(LAST_AREA_KEY);
      if (!raw) return { schema: "OpsHubLastArea.v1", byUserId: {} };
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object") {
        return { schema: "OpsHubLastArea.v1", byUserId: {} };
      }
      if (!data.byUserId || typeof data.byUserId !== "object") {
        // legacy single-entry shape { userId, cellLabel, cellId }
        if (data.userId && data.cellLabel) {
          return {
            schema: "OpsHubLastArea.v1",
            byUserId: {
              [data.userId]: {
                cellLabel: data.cellLabel,
                cellId: data.cellId || null,
                updatedAt: data.updatedAt || null,
              },
            },
          };
        }
        return { schema: "OpsHubLastArea.v1", byUserId: {} };
      }
      return data;
    } catch (_) {
      return { schema: "OpsHubLastArea.v1", byUserId: {} };
    }
  }

  function getLastAreaForUser(userId) {
    if (!userId) return null;
    const bag = loadLastAreaBag();
    const entry = bag.byUserId[userId];
    if (!entry || !entry.cellLabel) return null;
    return entry;
  }

  function saveLastAreaForUser(userId, cell) {
    if (!userId || !cell) return;
    try {
      const bag = loadLastAreaBag();
      bag.schema = "OpsHubLastArea.v1";
      bag.byUserId[userId] = {
        cellLabel: cell.name,
        cellId: cell.id || null,
        updatedAt: new Date().toISOString(),
      };
      localStorage.setItem(LAST_AREA_KEY, JSON.stringify(bag));
    } catch (_) {}
  }

  function clearExpertiseLock() {
    expertiseCellId = null;
    expertiseCellLabel = null;
    updateAreaLockChrome();
  }

  function setExpertiseLock(cell) {
    if (!cell) {
      clearExpertiseLock();
      return;
    }
    expertiseCellId = cell.id || null;
    expertiseCellLabel = cell.name || null;
    if (session && session.userId && !session.guest) {
      saveLastAreaForUser(session.userId, cell);
    }
    updateAreaLockChrome();
  }

  /** Resolve assigned labels → layout cells when present; keep label-only stubs if not on map. */
  function resolveAssignedAreaOptions() {
    const labels = (session && session.assignedCellLabels) || [];
    const cells = (layout && layout.cells) || [];
    return labels.map((label) => {
      const L = String(label).toUpperCase();
      const cell =
        cells.find((c) => String(c.name || "").toUpperCase() === L) ||
        cells.find((c) => {
          const n = String(c.name || "").toUpperCase();
          return n.includes(L) || L.includes(n);
        }) ||
        null;
      return {
        label: String(label),
        cell,
        onMap: !!cell,
      };
    });
  }

  function findCellForExpertiseLabel(label, preferredId) {
    if (!layout || !layout.cells) return null;
    if (preferredId) {
      const byId = layout.cells.find((c) => c.id === preferredId);
      if (byId && canAccessCell(byId)) return byId;
    }
    if (!label) return null;
    const L = String(label).toUpperCase();
    let cell = layout.cells.find(
      (c) => String(c.name || "").toUpperCase() === L
    );
    if (!cell) {
      cell = layout.cells.find((c) => {
        const n = String(c.name || "").toUpperCase();
        return n.includes(L) || L.includes(n);
      });
    }
    if (cell && canAccessCell(cell)) return cell;
    return null;
  }

  /**
   * O6: single SSOT for map footer hint (floor render must not clobber place lock).
   * Call after floor image, cells, or place-lock changes.
   */
  function updateShopMapNote() {
    const note = $("shop-map-note");
    if (!note) return;
    if (defineActive) {
      note.textContent =
        defineMode === "trace"
          ? "Trace mode — drag with finger to outline a cell"
          : "Dot mode — tap corners, then Approve cell";
      return;
    }
    if (!isSignedIn()) {
      note.textContent = "Sign in to use the plant map";
      return;
    }
    if (!layout.cells.length) {
      note.textContent = isRealTest()
        ? "REAL TEST is empty — Define Cells or import a layout (Admin → Data)"
        : "Load golden path ASM05 or Define Cells on the map";
      return;
    }
    const locked = !!(expertiseCellId || expertiseCellLabel);
    if (locked && mapDepth === "stations") {
      const name = expertiseCellLabel || "Area";
      const layer = getMapLayerEntry(activeMapLayerId);
      const layerBit =
        layer && layer.id !== "layout"
          ? ` · ${layer.shortLabel || layer.label}`
          : "";
      note.textContent = `Station map · ${name}${layerBit} — filters paint stations · tap a station for tools · Area map keeps lock`;
      return;
    }
    if (locked && mapDepth === "zoom") {
      const name = expertiseCellLabel || "Area";
      const layer = getMapLayerEntry(activeMapLayerId);
      const layerBit =
        layer && layer.id !== "layout"
          ? ` · filter ${layer.shortLabel || layer.label}`
          : "";
      note.textContent = `${name} directory${layerBit} — tap TimeTrack / 5S / MOM on this map · Plant map to walk the floor`;
      return;
    }
    if (locked) {
      const name = expertiseCellLabel || "Area";
      const layer = getMapLayerEntry(activeMapLayerId);
      const layerBit =
        layer && layer.id !== "layout"
          ? ` · filter ${layer.shortLabel || layer.label}`
          : "";
      note.textContent = `Working in ${name}${layerBit} — tap the cell to zoom it as the directory · tray tools · OpsHome returns here`;
      return;
    }
    if (!hasAllCellsAccess()) {
      note.textContent = "Pick your area of expertise to continue";
      return;
    }
    note.textContent =
      "Tap a defined cell (ASM55 / ASM05) — opens that cell’s map as the app directory";
  }

  function updateAreaLockChrome() {
    const bar = $("area-lock-bar");
    const labelEl = $("area-lock-label");
    if (!bar) return;
    const locked = !!(expertiseCellId || expertiseCellLabel);
    const onMap = navView === "map";
    bar.hidden = !(locked && onMap && isSignedIn());
    const name = expertiseCellLabel || "Area";
    if (labelEl && locked) {
      labelEl.textContent =
        mapDepth === "stations"
          ? `Stations · ${name}`
          : mapDepth === "zoom"
            ? `Directory · ${name}`
            : `Area locked · ${name}`;
    }
    const btnStations = $("btn-open-stations");
    const btnBackMap = $("btn-back-area-map");
    if (btnStations) {
      btnStations.hidden = !(
        locked &&
        onMap &&
        isSignedIn() &&
        (mapDepth === "area" || mapDepth === "zoom") &&
        !defineActive
      );
    }
    if (btnBackMap) {
      const showBack =
        locked &&
        onMap &&
        isSignedIn() &&
        (mapDepth === "stations" || mapDepth === "zoom");
      btnBackMap.hidden = !showBack;
      if (showBack) {
        btnBackMap.textContent =
          mapDepth === "stations" ? "Area map" : "Plant map";
      }
    }
    // O4: area tray visibility follows place lock on map
    if (typeof renderMapAreaTray === "function") {
      try {
        renderMapAreaTray();
      } catch (_) {}
    }
    updateShopMapNote();
    updateStationMapChrome();
  }

  function renderAreaPickList() {
    const root = $("area-pick-list");
    const lastRoot = $("area-pick-last");
    const sub = $("area-pick-sub");
    const hint = $("area-pick-hint");
    if (!root || !isSignedIn()) return;

    if (sub) {
      sub.textContent = `${session.displayName} · ${String(
        session.role
      ).toUpperCase()} — choose the cell you own today. Tools stay locked here until you change area.`;
    }
    if (hint) {
      hint.hidden = true;
      hint.textContent = "";
    }

    const options = resolveAssignedAreaOptions();
    const last = getLastAreaForUser(session.userId);
    const lastStillValid =
      last &&
      options.some(
        (o) =>
          String(o.label).toUpperCase() === String(last.cellLabel).toUpperCase()
      );

    if (lastRoot) {
      if (lastStillValid) {
        lastRoot.hidden = false;
        const lastCell = findCellForExpertiseLabel(last.cellLabel, last.cellId);
        const status = lastCell
          ? "On map · open directory"
          : "Label saved · map cell missing (load golden path)";
        lastRoot.innerHTML = `<p class="area-pick-section-label">Continue last area</p>
          <button type="button" class="btn btn-primary" id="btn-area-continue-last" data-label="${escapeHtml(
            last.cellLabel
          )}" data-cell-id="${escapeHtml(last.cellId || "")}">
            Continue · ${escapeHtml(last.cellLabel)}
            <span class="area-pick-last-meta">${escapeHtml(status)}</span>
          </button>`;
        const btn = $("btn-area-continue-last");
        if (btn) {
          btn.addEventListener("click", () => {
            pickAreaOfExpertise(last.cellLabel, last.cellId, {
              openHub: false,
              zoom: true,
            });
          });
        }
      } else {
        lastRoot.hidden = true;
        lastRoot.innerHTML = "";
      }
    }

    if (!options.length) {
      root.innerHTML =
        '<p class="help">No assigned cells on this session. Sign in as Admin for full plant, or ask Admin to set roster cellLabels.</p>';
      return;
    }

    const listLabel =
      lastStillValid && options.length > 1
        ? '<p class="area-pick-section-label">Or pick another area</p>'
        : options.length
          ? '<p class="area-pick-section-label">Your areas</p>'
          : "";

    root.innerHTML =
      listLabel +
      options
        .map((o) => {
          const meta = o.onMap
            ? `On map · open hub`
            : `Not on this layout yet — still locks label ${escapeHtml(o.label)}`;
          const miss = o.onMap ? "" : "missing";
          const metaClass = o.onMap ? "ok" : "";
          return `<button type="button" class="login-user-card area-pick-card ${miss}" data-area-label="${escapeHtml(
            o.label
          )}" data-cell-id="${escapeHtml(o.cell ? o.cell.id : "")}" role="listitem">
          <span class="login-user-name">${escapeHtml(o.label)}</span>
          <span class="login-user-meta ${metaClass}">${meta}</span>
        </button>`;
        })
        .join("");

    root.querySelectorAll("[data-area-label]").forEach((btn) => {
      btn.addEventListener("click", () => {
        pickAreaOfExpertise(
          btn.getAttribute("data-area-label"),
          btn.getAttribute("data-cell-id") || null,
          { openHub: false, zoom: true }
        );
      });
    });
  }

  /**
   * Lock expertise and optionally open cell hub.
   * @param {string} label
   * @param {string | null} preferredId
   * @param {{ openHub?: boolean, zoom?: boolean }} opts
   */
  function pickAreaOfExpertise(label, preferredId, opts) {
    const options = opts || {};
    const openHub = options.openHub === true;
    const doZoom = options.zoom !== false;
    const cell = findCellForExpertiseLabel(label, preferredId);

    if (cell) {
      setExpertiseLock(cell);
      if (openHub) {
        openCell(cell.id);
        toast(`Area locked · ${cell.name}`);
      } else if (doZoom) {
        enterAreaZoom(cell);
        toast(`Directory · ${cell.name}`);
      } else {
        showView("map");
        toast(`Area locked · ${cell.name}`);
      }
      return true;
    }

    // Label assigned but cell not on layout — still lock label; send to map with seed help
    if (label) {
      expertiseCellId = null;
      expertiseCellLabel = String(label);
      if (session && session.userId && !session.guest) {
        saveLastAreaForUser(session.userId, {
          id: preferredId || null,
          name: label,
        });
      }
      updateAreaLockChrome();
      showView("map");
      toast(
        `Area “${label}” locked — add/load that cell on the map (golden path) to open hub`
      );
      return true;
    }

    const hint = $("area-pick-hint");
    if (hint) {
      hint.hidden = false;
      hint.textContent = "Could not lock that area — try another";
    }
    return false;
  }

  /** After sign-in / session restore: deep link → area pick → map. */
  function routeAfterAuth(opts) {
    const options = opts || {};
    if (applyUrlCellDeepLink()) return;
    if (needsForcedAreaPick()) {
      // Prefer last area only as a prompt on the pick screen (not auto-skip) unless resume flag
      if (options.autoLast && session) {
        const last = getLastAreaForUser(session.userId);
        if (last && last.cellLabel) {
          const ok = pickAreaOfExpertise(last.cellLabel, last.cellId, {
            openHub: false,
            zoom: true,
          });
          if (ok && (expertiseCellId || expertiseCellLabel)) return;
        }
      }
      showView("area-pick");
      return;
    }
    showView("map");
  }

  /** Cell access by label match (case-insensitive) or allCells. */
  function canAccessCell(cell) {
    if (!cell) return false;
    if (!isSignedIn()) return false;
    if (session.allCells || session.role === "admin") return true;
    const labels = (session.assignedCellLabels || []).map((x) =>
      String(x).toUpperCase()
    );
    if (!labels.length && session.guest) return true; // kiosk: open cells for ungated tools
    const name = String(cell.name || "").toUpperCase();
    if (labels.includes(name)) return true;
    // partial: "ASM05" matches cell name containing ASM05
    return labels.some((L) => name === L || name.includes(L) || L.includes(name));
  }

  /**
   * O5: dim/hide unassigned cells for roles with assignments.
   * Admin / allCells / guest-with-no-labels → no role-scope paint (full plant).
   * Does not clear place lock or map layer.
   */
  function getMapScopeMode() {
    try {
      const v = localStorage.getItem(MAP_SCOPE_MODE_KEY);
      if (v === "hide" || v === "dim") return v;
    } catch (_) {}
    return "dim";
  }

  function setMapScopeMode(mode) {
    const next = mode === "hide" ? "hide" : "dim";
    try {
      localStorage.setItem(MAP_SCOPE_MODE_KEY, next);
    } catch (_) {}
    // Paint only — never touch expertise lock or activeMapLayerId
    if (navView === "map") renderCells();
    renderMapLayerChrome();
  }

  /** True when this signed-in user should get role-scope map paint (dim/hide out cells). */
  function usesRoleMapScope() {
    if (!isSignedIn()) return false;
    if (hasAllCellsAccess()) return false;
    const labels = session.assignedCellLabels || [];
    return labels.length > 0;
  }

  /** Active place-lock cell ("you are here") for stroke highlight. */
  function isExpertiseCell(cell) {
    if (!cell) return false;
    if (!expertiseCellId && !expertiseCellLabel) return false;
    if (expertiseCellId && cell.id && cell.id === expertiseCellId) return true;
    if (expertiseCellLabel) {
      return (
        normalizeCellKey(cell.name) === normalizeCellKey(expertiseCellLabel)
      );
    }
    return false;
  }

  function sessionRoleForApp(toolId) {
    if (!session) return null;
    const r = session.role;
    if (toolId === "5s-anchor") {
      if (r === "operator" || session.guest) return "operator";
      if (r === "admin") return "admin";
      if (r === "wtl" || r === "manager") return "manager";
      return "supervisor";
    }
    // MOM + others: map quality/eng/maint → tmo powers
    if (r === "operator" || session.guest) return "operator";
    if (r === "admin") return "admin";
    if (r === "wtl") return "wtl";
    return "tmo";
  }

  function updateSessionChrome() {
    const chip = $("session-chip");
    const label = $("session-chip-label");
    const signOut = $("btn-sign-out");
    const defBtn = $("btn-define-cells");
    const admBtn = $("btn-admin");
    if (!isSignedIn()) {
      if (chip) chip.hidden = true;
      if (signOut) signOut.hidden = true;
      if (defBtn) defBtn.hidden = true;
      if (admBtn) admBtn.hidden = true;
      const fieldLogin = $("btn-field");
      if (fieldLogin) fieldLogin.hidden = false;
      closeHeaderDrawer();
      syncHeaderDrawerMode();
      return;
    }
    if (chip && label) {
      chip.hidden = false;
      const cells =
        session.allCells || session.role === "admin"
          ? "all cells"
          : (session.assignedCellLabels || []).join(", ") || "no cells";
      const areaBit = expertiseCellLabel ? ` · ${expertiseCellLabel}` : "";
      label.textContent = `${session.displayName} · ${String(
        session.role
      ).toUpperCase()}${areaBit}`;
      const changeHint =
        !hasAllCellsAccess() && (session.assignedCellLabels || []).length
          ? " · tap to change area"
          : "";
      chip.title = `${session.displayName} (${session.role}) · ${cells}${
        expertiseCellLabel ? ` · locked ${expertiseCellLabel}` : ""
      }${changeHint}`;
    }
    if (signOut) signOut.hidden = false;
    // Settings (Admin gear): admin only, any signed-in view except login
    const adminish = isAdminSession();
    if (admBtn) admBtn.hidden = !adminish;
    const fieldBtn = $("btn-field");
    if (fieldBtn) fieldBtn.hidden = false;
    // Define / edit outlines: Admin + TMO on the shop map (not hub/staff)
    const onMap = navView === "map";
    if (defBtn) {
      defBtn.hidden = !(canEditOutlines() && onMap);
      if (!onMap && defineActive) setDefineActive(false);
    }
    const areaEdit = $("btn-area-dir-edit");
    if (areaEdit) {
      areaEdit.hidden = !(canEditOutlines() && (navView === "area" || navView === "station"));
    }
    renderNotifChrome();
    syncHeaderDrawerMode();
  }

  function parkLoginPinRow() {
    const row = $("login-pin-row");
    const list = $("login-user-list");
    if (!row || !list) return;
    list.insertAdjacentElement("afterend", row);
  }

  function placeLoginPinRow() {
    const row = $("login-pin-row");
    const list = $("login-user-list");
    if (!row || !list) return;
    const selected = list.querySelector(".login-user-card.selected");
    if (pendingLoginUserId && selected) {
      row.hidden = false;
      selected.insertAdjacentElement("afterend", row);
    } else {
      row.hidden = true;
      parkLoginPinRow();
    }
  }

  function renderLoginList() {
    const root = $("login-user-list");
    if (!root) return;
    loadRoster();
    // innerHTML would destroy #login-pin-row if it lives inside the list
    parkLoginPinRow();
    root.innerHTML = roster.users
      .map((u) => {
        const cells = u.allCells
          ? "All cells"
          : (u.cellLabels || []).join(", ") || "No cells";
        const on = pendingLoginUserId === u.id;
        const sel = on ? "selected" : "";
        return `<button type="button" class="login-user-card ${sel}" data-user-id="${escapeHtml(
          u.id
        )}" role="listitem" aria-pressed="${on ? "true" : "false"}">
          <span class="login-user-name">${escapeHtml(u.displayName)}</span>
          <span class="login-user-meta">${escapeHtml(
            String(u.role).toUpperCase()
          )} · ${escapeHtml(cells)}</span>
        </button>`;
      })
      .join("");
    root.querySelectorAll("[data-user-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        pendingLoginUserId = btn.getAttribute("data-user-id");
        renderLoginList();
        root.querySelectorAll(".login-user-card").forEach((card) => {
          if (!card.classList.contains("selected")) card.blur();
        });
        const pin = $("login-pin");
        if (pin) {
          pin.value = "";
          pin.focus({ preventScroll: true });
          pin.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
        const hint = $("login-hint");
        if (hint) {
          hint.hidden = true;
          hint.textContent = "";
        }
      });
    });
    placeLoginPinRow();
  }

  function completeSignIn(user, opts) {
    const s = {
      schema: "PlantSession.v1",
      userId: user.id,
      displayName: user.displayName,
      role: user.role,
      assignedCellLabels: user.allCells ? [] : user.cellLabels || [],
      allCells: !!user.allCells || user.role === "admin",
      guest: !!opts?.guest,
      mock: true,
      signedInAt: new Date().toISOString(),
    };
    saveSession(s);
    clearExpertiseLock();
    try {
      if (!s.guest) localStorage.setItem(LAST_USER_KEY, user.id);
    } catch (_) {}
    updateSessionChrome();
    pendingLoginUserId = null;
    toast(`Signed in as ${s.displayName} (${s.role})`);
    // Auth E: ensure TMO demo inbox isn't empty cold (once per workspace)
    try {
      if (
        !s.guest &&
        s.role !== "operator" &&
        isDemo() &&
        loadNotifBag().items.length === 0
      ) {
        const seeded = loadNotifBag();
        if (!seeded.autoSeeded) {
          seedDemoNotifications();
          const bag = loadNotifBag();
          bag.autoSeeded = true;
          saveNotifBag(bag);
        }
      }
    } catch (_) {}
    renderNotifChrome();
    // O1: assigned-cell roles pick area before free map roam
    routeAfterAuth({ autoLast: false });
  }

  function signInWithPin() {
    loadRoster();
    const id = pendingLoginUserId;
    const user = roster.users.find((u) => u.id === id);
    const hint = $("login-hint");
    if (!user) {
      if (hint) {
        hint.hidden = false;
        hint.textContent = "Pick a user first";
      }
      return;
    }
    const pin = ($("login-pin")?.value || "").trim();
    if (String(user.pin) !== pin) {
      if (hint) {
        hint.hidden = false;
        hint.textContent = "Wrong PIN";
      }
      return;
    }
    if (hint) hint.hidden = true;
    completeSignIn(user);
  }

  function signInGuestOperator() {
    completeSignIn(
      {
        id: "guest-operator",
        displayName: "Kiosk operator",
        role: "operator",
        allCells: true,
        cellLabels: [],
      },
      { guest: true }
    );
  }

  function signOut() {
    saveSession(null);
    pendingLoginUserId = null;
    selectedCellId = null;
    clearExpertiseLock();
    updateSessionChrome();
    showView("login");
    renderLoginList();
    toast("Signed out");
  }
  const CELL_COLORS = [
    "#3dba7a",
    "#4dabf7",
    "#f0b429",
    "#da77f2",
    "#ff8787",
    "#69db7c",
    "#74c0fc",
    "#ffd43b",
  ];

  /** @type {{ schema: string, plantName: string, floorPlan: { kind: string, src: string }, cells: Array, updatedAt: string }} */
  let layout = null;
  /** @type {{ schema: string, activeId: string, workspaces: Array }} */
  let registry = null;
  /** @type {Array} */
  let tools = [];
  let selectedCellId = null;
  let defineActive = false;
  let defineMode = "trace"; // 'trace' | 'dots'
  let drawing = false;
  /** When set, define mode re-draws this cell (keeps name/stations). */
  let editingCellId = null;
  /** When true, define mode: tap existing cell to start edit (no new draw until pick). */
  let pickCellToEdit = false;
  /** @type {{x:number,y:number}[]} percent coords */
  let draftPoints = [];
  /**
   * Dots vertex drag: press-hold on a corner, drag into place, release.
   * Touch uses a short hold so map pan still works.
   */
  let vertexDrag = {
    /** @type {number} */
    index: -1,
    pending: false,
    active: false,
    pointerId: null,
    timer: null,
    startClientX: 0,
    startClientY: 0,
    moved: false,
  };
  /** @type {number} selected corner for nudge pad / handles */
  let selectedVertexIndex = -1;
  let toastTimer = null;
  let adminTab = "floor";
  /** @type {'login'|'area-pick'|'map'|'hub'|'staff'} */
  let navView = "map";

  const $ = (id) => document.getElementById(id);

  function layoutKey(wsId) {
    return `opshub_ws_${wsId}_layout_v1`;
  }

  function stdworkKey(wsId) {
    return `opshub_ws_${wsId}_stdwork_v1`;
  }

  function pulseKey(wsId) {
    return `opshub_ws_${wsId}_pulse_v1`;
  }

  function rosterStorageKey(wsId) {
    return `opshub_ws_${wsId}_roster_v1`;
  }

  function notifStorageKey(wsId) {
    return `opshub_ws_${wsId}_notif_v1`;
  }

  function placeTreeStorageKey(wsId, areaKey) {
    const safe = String(areaKey || "cell")
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .slice(0, 48);
    return `opshub_ws_${wsId}_place_tree_${safe}_v1`;
  }

  function indexPlaceTree(tree) {
    if (!tree || tree.schema !== "PlaceTree.v1") return;
    const areaId = tree.areaId || "cell-asm05";
    const label = String(tree.areaLabel || "ASM05").toUpperCase();
    placeTreeByArea.set(areaId, tree);
    placeTreeByArea.set(label, tree);
    placeTreeByArea.set(tree.areaLabel || label, tree);
  }

  function clearPlaceTreeMemory() {
    placeTreeByArea.clear();
  }

  function listPlaceTreeKeys(wsId) {
    const prefix = `opshub_ws_${wsId}_place_tree_`;
    const keys = [];
    try {
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k && k.startsWith(prefix) && k.endsWith("_v1")) keys.push(k);
      }
    } catch (_) {}
    return keys;
  }

  function dumpPlaceTrees(wsId) {
    const out = {};
    listPlaceTreeKeys(wsId).forEach((k) => {
      try {
        const parsed = JSON.parse(localStorage.getItem(k) || "null");
        if (parsed && parsed.schema === "PlaceTree.v1") {
          const name = parsed.areaLabel || parsed.areaId || k;
          out[name] = parsed;
        }
      } catch (_) {}
    });
    return out;
  }

  function writePlaceTrees(wsId, trees) {
    listPlaceTreeKeys(wsId).forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch (_) {}
    });
    if (!trees || typeof trees !== "object") return;
    Object.keys(trees).forEach((name) => {
      const tree = trees[name];
      if (!tree || tree.schema !== "PlaceTree.v1") return;
      const area = tree.areaLabel || tree.areaId || name;
      try {
        localStorage.setItem(
          placeTreeStorageKey(wsId, area),
          JSON.stringify(tree)
        );
      } catch (_) {}
    });
  }

  function ingestPlaceTreeFact(fact, opts) {
    const quiet = !!(opts && opts.quiet);
    const tree = fact && (fact.payload?.placeTree || fact.placeTree);
    if (!tree || tree.schema !== "PlaceTree.v1") return;
    const wsId =
      fact.workspaceId ||
      fact.payload?.workspaceId ||
      (registry && registry.activeId);
    if (!wsId) return;
    const area = tree.areaLabel || tree.areaId || "cell";
    const bag = dumpPlaceTrees(wsId);
    bag[area] = tree;
    writePlaceTrees(wsId, bag);
    if (wsId === (registry && registry.activeId)) {
      loadPlaceTreesForWorkspace(wsId);
      const cell = getSelectedCell();
      if (cell && navView === "area") {
        try {
          renderAreaDirectory(cell);
        } catch (_) {}
      }
      if (!quiet) toast("TimeTrack stations saved for this workspace");
    }
  }

  function consumeIncomingPlaceTree() {
    try {
      const params = new URLSearchParams(window.location.search || "");
      const raw = params.get("placeTree");
      if (raw) {
        let parsed = null;
        try {
          parsed = JSON.parse(raw);
        } catch (_) {
          try {
            parsed = JSON.parse(decodeURIComponent(raw));
          } catch (e2) {
            parsed = null;
          }
        }
        if (parsed && parsed.schema === "PlaceTree.v1") {
          ingestPlaceTreeFact({
            workspaceId: params.get("workspaceId") || registry?.activeId,
            payload: { placeTree: parsed, workspaceId: registry?.activeId },
          }, { quiet: true });
          params.delete("placeTree");
          const u = new URL(window.location.href);
          u.searchParams.delete("placeTree");
          history.replaceState(null, "", u.toString());
        }
      }
    } catch (_) {}
    try {
      const m = document.cookie.match(/(?:^|; )chantz_place_tree_bridge=([^;]*)/);
      if (m && m[1]) {
        const decoded = decodeURIComponent(m[1]);
        const parsed = JSON.parse(decoded);
        if (parsed && parsed.schema === "PlaceTree.v1") {
          ingestPlaceTreeFact({
            workspaceId: parsed.workspaceId || registry?.activeId,
            payload: { placeTree: parsed, workspaceId: parsed.workspaceId },
          }, { quiet: true });
        }
        document.cookie =
          "chantz_place_tree_bridge=; path=/; max-age=0";
      }
    } catch (_) {}
  }

  function loadPlaceTreesForWorkspace(wsId) {
    clearPlaceTreeMemory();
    const id = wsId || (registry && registry.activeId);
    if (!id) return;
    const stored = dumpPlaceTrees(id);
    const names = Object.keys(stored);
    if (names.length) {
      names.forEach((n) => indexPlaceTree(stored[n]));
      return;
    }
    const meta = registry && registry.workspaces.find((w) => w.id === id);
    const isSlotA =
      id === DEFAULT_DEMO_ID || (meta && meta.slot === "A");
    if (isSlotA) {
      try {
        const legacy = localStorage.getItem(LEGACY_PLACE_TREE_ASM05);
        if (legacy) {
          const parsed = JSON.parse(legacy);
          if (parsed && parsed.schema === "PlaceTree.v1") {
            writePlaceTrees(id, { ASM05: parsed });
            indexPlaceTree(parsed);
            return;
          }
        }
      } catch (_) {}
      writePlaceTrees(id, { ASM05: PLACE_TREE_ASM05 });
      indexPlaceTree(PLACE_TREE_ASM05);
    }
  }

  function copyStorageKey(fromKey, toKey) {
    try {
      const raw = localStorage.getItem(fromKey);
      if (raw != null) localStorage.setItem(toKey, raw);
      else localStorage.removeItem(toKey);
    } catch (_) {}
  }

  function copyWorkspaceBag(fromId, toId) {
    if (!fromId || !toId || fromId === toId) return;
    copyStorageKey(layoutKey(fromId), layoutKey(toId));
    copyStorageKey(stdworkKey(fromId), stdworkKey(toId));
    copyStorageKey(pulseKey(fromId), pulseKey(toId));
    copyStorageKey(rosterStorageKey(fromId), rosterStorageKey(toId));
    copyStorageKey(notifStorageKey(fromId), notifStorageKey(toId));
    writePlaceTrees(toId, dumpPlaceTrees(fromId));
  }

  function wipeWorkspaceBag(wsId) {
    if (!wsId || wsId === REAL_TEST_ID) return;
    [
      layoutKey(wsId),
      stdworkKey(wsId),
      pulseKey(wsId),
      rosterStorageKey(wsId),
      notifStorageKey(wsId),
    ].forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch (_) {}
    });
    listPlaceTreeKeys(wsId).forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch (_) {}
    });
  }

  function readJsonKey(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  // ── helpers ──────────────────────────────────────────────
  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    let lift = 16;
    document.querySelectorAll(".map-layer-bar").forEach((bar) => {
      if (!bar || bar.hidden) return;
      const cs = window.getComputedStyle(bar);
      if (cs.display === "none" || cs.visibility === "hidden") return;
      const r = bar.getBoundingClientRect();
      if (r.height < 8) return;
      if (r.top < window.innerHeight && r.bottom > 0) {
        lift = Math.max(lift, Math.round(window.innerHeight - r.top) + 12);
      }
    });
    el.style.bottom = `calc(${lift}px + var(--safe-bottom, 0px))`;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function headerDrawerCompact() {
    return window.matchMedia("(max-width: 639px)").matches;
  }

  function closeHeaderDrawer() {
    const drawer = $("header-drawer");
    const menu = $("btn-menu");
    if (drawer) {
      drawer.classList.remove("is-open");
      if (headerDrawerCompact()) drawer.hidden = true;
      else drawer.hidden = false;
    }
    if (menu) menu.setAttribute("aria-expanded", "false");
  }

  function openHeaderDrawer() {
    const drawer = $("header-drawer");
    const menu = $("btn-menu");
    if (!drawer) return;
    drawer.hidden = false;
    drawer.classList.add("is-open");
    if (menu) menu.setAttribute("aria-expanded", "true");
  }

  function toggleHeaderDrawer() {
    const drawer = $("header-drawer");
    if (!drawer) return;
    if (drawer.classList.contains("is-open") && !drawer.hidden) closeHeaderDrawer();
    else openHeaderDrawer();
  }

  function syncHeaderDrawerMode() {
    const menu = $("btn-menu");
    const drawer = $("header-drawer");
    const compact = headerDrawerCompact();
    const signed = isSignedIn();
    if (menu) menu.hidden = !signed || !compact;
    if (!drawer) return;
    if (!compact) {
      drawer.hidden = false;
      drawer.classList.remove("is-open");
      if (menu) menu.setAttribute("aria-expanded", "false");
    } else if (!drawer.classList.contains("is-open")) {
      drawer.hidden = true;
    }
  }

  /**
   * Default shift hours H for staffing window.
   * Pilot uses 50/6 so R=6 → C₁=50 u/op/window → D=100 → N=2 (exact).
   * @see plan/STAFFING_FROM_TIMETRACK.md
   */
  const DEFAULT_DEMAND_WINDOW_HOURS = 50 / 6;
  const DEFAULT_OR_TARGET = 1;

  function defaultStation(name, demand, opsNeeded) {
    return {
      id: uid("st"),
      name: name || "Station",
      demand: demand != null ? demand : 0,
      demandUnit: "pcs",
      demandWindowHours: DEFAULT_DEMAND_WINDOW_HOURS,
      orTarget: DEFAULT_OR_TARGET,
      unitsPerOpPerHour: null,
      rateStudyId: null,
      rateStudyName: null,
      rateUpdatedAt: null,
      opsNeeded: opsNeeded != null ? opsNeeded : 0,
      opsNeededManual: true,
      opsPlaced: 0,
      fiveSOps: 0,
    };
  }

  /** Ensure cell has stations[] for OpsMap staffing (golden path). */
  function ensureCellStations(cell) {
    if (!cell) return cell;
    if (!Array.isArray(cell.stations) || cell.stations.length === 0) {
      cell.stations = [
        defaultStation("Station 1", 0, 0),
        defaultStation("Station 2", 0, 0),
      ];
    }
    cell.stations.forEach((s) => {
      if (s.demand == null) s.demand = 0;
      if (s.opsNeeded == null) s.opsNeeded = 0;
      if (s.opsPlaced == null) s.opsPlaced = 0;
      if (s.fiveSOps == null) s.fiveSOps = 0;
      if (!s.demandUnit) s.demandUnit = "pcs";
      if (!s.id) s.id = uid("st");
      if (s.demandWindowHours == null || !(Number(s.demandWindowHours) > 0)) {
        s.demandWindowHours = DEFAULT_DEMAND_WINDOW_HOURS;
      }
      if (s.orTarget == null || !(Number(s.orTarget) > 0)) {
        s.orTarget = DEFAULT_OR_TARGET;
      }
      if (s.opsNeededManual == null) s.opsNeededManual = true;
      if (s.unitsPerOpPerHour === undefined) s.unitsPerOpPerHour = null;
    });
    if (cell.fiveSOpsAssigned == null) cell.fiveSOpsAssigned = 0;
    // Headcount on hand for this cell/shift (vs station + 5S demand)
    if (cell.availableOps == null) cell.availableOps = 0;
    return cell;
  }

  // ── P3 stdwork.snapshot (TimeTrack → OpsMap) ─────────────
  function normalizeStationKey(name) {
    return String(name || "")
      .toLowerCase()
      .replace(/station\s*/g, "st")
      .replace(/[^a-z0-9]/g, "");
  }

  function normalizeCellKey(name) {
    return String(name || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
  }

  /**
   * N = ceil(D / (R × H × OR))
   * @see plan/STAFFING_FROM_TIMETRACK.md
   */
  function computeOpsNeeded(D, R, H, OR) {
    const d = Number(D) || 0;
    const r = Number(R) || 0;
    const h = Number(H) || 0;
    const or = Number(OR) > 0 ? Number(OR) : 1;
    if (!(d > 0) || !(r > 0) || !(h > 0)) return 0;
    return Math.ceil(d / (r * h * or));
  }

  function loadStdworkBag(wsId) {
    const id = wsId || (registry && registry.activeId);
    if (!id) return { schema: "StdworkBag.v1", snapshots: [] };
    try {
      const raw = localStorage.getItem(stdworkKey(id));
      if (!raw) return { schema: "StdworkBag.v1", snapshots: [] };
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.snapshots)) {
        return { schema: "StdworkBag.v1", snapshots: [] };
      }
      return parsed;
    } catch {
      return { schema: "StdworkBag.v1", snapshots: [] };
    }
  }

  function saveStdworkBag(bag, wsId) {
    const id = wsId || (registry && registry.activeId);
    if (!id) return;
    bag.schema = "StdworkBag.v1";
    bag.updatedAt = new Date().toISOString();
    localStorage.setItem(stdworkKey(id), JSON.stringify(bag));
  }

  function upsertStdworkSnapshot(fact) {
    if (!fact || fact.factType !== "stdwork.snapshot") return false;
    const targetWs =
      fact.workspaceId ||
      fact.payload?.workspaceId ||
      (registry && registry.activeId);
    const bag = loadStdworkBag(targetWs);
    const cellKey = normalizeCellKey(fact.labels?.cell || fact.hierarchy?.cellId);
    const stKey = normalizeStationKey(fact.labels?.station || fact.hierarchy?.stationId);
    bag.snapshots = (bag.snapshots || []).filter((s) => {
      const c = normalizeCellKey(s.labels?.cell || s.hierarchy?.cellId);
      const st = normalizeStationKey(s.labels?.station || s.hierarchy?.stationId);
      return !(c === cellKey && st === stKey);
    });
    bag.snapshots.push(fact);
    saveStdworkBag(bag, targetWs);
    return true;
  }

  function findSnapshotForStation(cell, station) {
    const bag = loadStdworkBag();
    const cellKey = normalizeCellKey(cell.name);
    const stKey = normalizeStationKey(station.name);
    const matches = (bag.snapshots || []).filter((s) => {
      const c = normalizeCellKey(s.labels?.cell || s.hierarchy?.cellId);
      const st = normalizeStationKey(s.labels?.station || s.hierarchy?.stationId);
      if (c && c !== cellKey) return false;
      if (!stKey) return !st;
      return st === stKey || st.includes(stKey) || stKey.includes(st);
    });
    if (!matches.length) return null;
    matches.sort((a, b) =>
      String(b.producedAt || "").localeCompare(String(a.producedAt || ""))
    );
    return matches[0];
  }

  function applyRateToStation(station, fact, opts) {
    const options = opts || {};
    const R = Number(fact?.payload?.unitsPerOpPerHour) || 0;
    if (!(R > 0)) return false;
    station.unitsPerOpPerHour = R;
    station.rateStudyId = fact.payload?.studyId ?? null;
    station.rateStudyName = fact.payload?.studyName || null;
    station.rateUpdatedAt = fact.producedAt || new Date().toISOString();
    if (Number(fact.payload?.orTarget) > 0 && !(Number(station.orTarget) > 0)) {
      station.orTarget = Number(fact.payload.orTarget);
    }
    if (options.forceAuto) station.opsNeededManual = false;
    recomputeStationOpsNeeded(station);
    return true;
  }

  function recomputeStationOpsNeeded(station) {
    const R = Number(station.unitsPerOpPerHour) || 0;
    if (!(R > 0)) return station.opsNeeded;
    if (station.opsNeededManual) return station.opsNeeded;
    const N = computeOpsNeeded(
      station.demand,
      R,
      station.demandWindowHours,
      station.orTarget
    );
    station.opsNeeded = N;
    return N;
  }

  function stationMatchesSnapshot(station, fact) {
    const stKey = normalizeStationKey(station.name);
    const factKey = normalizeStationKey(
      fact.labels?.station || fact.hierarchy?.stationId
    );
    if (!factKey) return true; // cell-level rate
    if (!stKey) return false;
    return stKey === factKey || stKey.includes(factKey) || factKey.includes(stKey);
  }

  /** Refresh R from bag onto layout; respect opsNeededManual. */
  function applyStdworkBagToLayout() {
    if (!layout || !layout.cells) return 0;
    let applied = 0;
    layout.cells.forEach((cell) => {
      ensureCellStations(cell);
      cell.stations.forEach((st) => {
        const snap = findSnapshotForStation(cell, st);
        if (!snap) return;
        applyRateToStation(st, snap, { forceAuto: false });
        applied++;
      });
    });
    if (applied) saveLayout();
    return applied;
  }

  function ingestStdworkFact(fact) {
    if (!fact || fact.schema !== "PlantFact.v1" || fact.factType !== "stdwork.snapshot") {
      return false;
    }
    const R = Number(fact.payload?.unitsPerOpPerHour) || 0;
    if (!(R > 0)) {
      toast("Received study with no rate (WACT missing)");
      return false;
    }
    upsertStdworkSnapshot(fact);
    const factWs = fact.workspaceId || fact.payload?.workspaceId || null;
    const activeWs = registry && registry.activeId;
    if (factWs && activeWs && factWs !== activeWs) {
      toast(
        `TimeTrack rate saved on workspace ${factWs} (not the open demo). Switch to that demo to paint the map.`
      );
      return true;
    }
    const cellKey = normalizeCellKey(fact.labels?.cell);
    let matched = false;
    (layout.cells || []).forEach((cell) => {
      if (cellKey && normalizeCellKey(cell.name) !== cellKey) return;
      ensureCellStations(cell);
      const candidates = cell.stations.filter((st) =>
        stationMatchesSnapshot(st, fact)
      );
      const targets =
        candidates.length > 0
          ? candidates
          : cell.stations.length === 1
            ? [cell.stations[0]]
            : [];
      targets.forEach((st) => {
        applyRateToStation(st, fact, { forceAuto: true });
        matched = true;
      });
    });
    if (matched) {
      saveLayout();
      const cellName = fact.labels?.cell || "cell";
      const stName = fact.labels?.station || "station";
      toast(`TimeTrack rate: ${R.toFixed(1)} u/op/h · ${cellName} · ${stName}`);
      if (navView === "staff" && selectedCellId) {
        const cell = layout.cells.find((c) => c.id === selectedCellId);
        if (cell) renderStaffStations(cell);
      }
      if (navView === "hub" && selectedCellId) {
        const cell = layout.cells.find((c) => c.id === selectedCellId);
        if (cell) {
          renderHubPulse(cell);
          renderStationSnap(cell);
        }
      }
      refreshAreaDirSentenceIfCell(fact.labels?.cell);
    } else {
      toast(`Rate saved (${R.toFixed(1)} u/op/h) — open Staff on matching cell`);
    }
    return true;
  }

  /** Demo / tablet: inject R=6 for Station 1 without TimeTrack approve. */
  function injectDemoRate(cell, stationIdx, R) {
    ensureCellStations(cell);
    const st = cell.stations[stationIdx];
    if (!st) return;
    const rate = R != null ? R : 6;
    const fact = {
      schema: "PlantFact.v1",
      factId: uid("demo-stdwork"),
      factType: "stdwork.snapshot",
      plantId: "plant-local",
      hierarchy: {
        cellId: cell.id,
        stationId: st.id,
      },
      labels: {
        cell: cell.name,
        station: st.name,
      },
      workspaceId: registry?.activeId || null,
      producedBy: "opshub-demo",
      producedAt: new Date().toISOString(),
      payload: {
        studyId: "demo-inject",
        studyName: "Demo rate inject",
        status: "approved",
        unitsPerOpPerHour: rate,
        rateUnit: "units/op/hour",
        standardTimeSecPerUnit: rate > 0 ? 3600 / rate : null,
        orTarget: 1,
        crewSizeAssumed: 1,
        methodNotes: "Injected from OpsHub Staff (demo)",
      },
    };
    ingestStdworkFact(fact);
  }

  // ── P5–P6 cell pulse (5S / M.O.M. chips) ─────────────────
  function loadPulseBag() {
    if (!registry) return { schema: "CellPulseBag.v1", cells: {} };
    try {
      const raw = localStorage.getItem(pulseKey(registry.activeId));
      if (!raw) return { schema: "CellPulseBag.v1", cells: {} };
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.cells !== "object") {
        return { schema: "CellPulseBag.v1", cells: {} };
      }
      return parsed;
    } catch {
      return { schema: "CellPulseBag.v1", cells: {} };
    }
  }

  function savePulseBag(bag) {
    if (!registry) return;
    bag.schema = "CellPulseBag.v1";
    bag.updatedAt = new Date().toISOString();
    localStorage.setItem(pulseKey(registry.activeId), JSON.stringify(bag));
  }

  function getCellPulse(cellName) {
    const bag = loadPulseBag();
    const key = normalizeCellKey(cellName);
    return bag.cells[key] || null;
  }

  function patchCellPulse(cellName, patch) {
    const bag = loadPulseBag();
    const key = normalizeCellKey(cellName);
    const prev = bag.cells[key] || {};
    bag.cells[key] = {
      ...prev,
      ...patch,
      cell: cellName,
      updatedAt: new Date().toISOString(),
    };
    savePulseBag(bag);
    return bag.cells[key];
  }

  function ingestPulseFact(fact) {
    if (!fact || fact.schema !== "PlantFact.v1") return false;
    const cellLabel =
      fact.labels?.cell ||
      fact.labels?.area ||
      fact.hierarchy?.cellId ||
      fact.payload?.areaCode ||
      fact.payload?.cellName ||
      "";
    if (!cellLabel) return false;
    const name = String(cellLabel);

    if (fact.factType === "fiveS.status" || fact.factType === "fiveS.score") {
      const p = fact.payload || {};
      patchCellPulse(name, {
        fiveS: {
          status: p.status || "unknown",
          openTags: Number(p.openTags) || 0,
          openActions: Number(p.openActions) || 0,
          auditInProgress: !!p.auditInProgress,
          lastScorePct: p.lastScorePct != null ? Number(p.lastScorePct) : null,
          message: p.message || null,
          producedAt: fact.producedAt || new Date().toISOString(),
        },
      });
      refreshHubPulseIfCell(name);
      return true;
    }

    if (
      fact.factType === "issue.summary" ||
      fact.factType === "issue.opened" ||
      fact.factType === "issue.closed"
    ) {
      const p = fact.payload || {};
      const openCount =
        p.openCount != null
          ? Number(p.openCount)
          : p.openIssues != null
            ? Number(p.openIssues)
            : null;
      if (openCount == null && fact.factType !== "issue.summary") {
        // Incremental: bump from last known
        const prev = getCellPulse(name);
        const base = prev?.mom?.openCount ?? 0;
        const delta = fact.factType === "issue.opened" ? 1 : -1;
        patchCellPulse(name, {
          mom: {
            openCount: Math.max(0, base + delta),
            producedAt: fact.producedAt || new Date().toISOString(),
          },
        });
      } else {
        patchCellPulse(name, {
          mom: {
            openCount: Math.max(0, openCount || 0),
            totalCount: p.totalCount != null ? Number(p.totalCount) : null,
            producedAt: fact.producedAt || new Date().toISOString(),
          },
        });
      }
      refreshHubPulseIfCell(name);
      return true;
    }

    if (fact.factType === "quality.ftq") {
      const p = fact.payload || {};
      patchCellPulse(name, {
        ftq: {
          defectCount: Number(p.defectCount) || 0,
          lastCode: p.lastCode || (p.topDefects && p.topDefects[0] && p.topDefects[0].code) || null,
          producedAt: fact.producedAt || new Date().toISOString(),
        },
      });
      refreshHubPulseIfCell(name);
      return true;
    }

    return false;
  }

  function refreshHubPulseIfCell(cellName) {
    if (navView === "area") {
      refreshAreaDirSentenceIfCell(cellName);
    }
    if (navView !== "hub" || !selectedCellId) return;
    const cell = layout.cells.find((c) => c.id === selectedCellId);
    if (!cell) return;
    if (normalizeCellKey(cell.name) !== normalizeCellKey(cellName)) return;
    renderHubPulse(cell);
  }

  /** Crop one-sentence: PlaceTree + stdwork bag + pulse. No WACT/TAKT math. */
  function cellSentence(cell) {
    const name = (cell && cell.name) || "Cell";
    const tree = placeTreeForCell(cell);
    const all = tree && Array.isArray(tree.stations) ? tree.stations : [];
    const approved = all.filter((s) => s && s.status === "approved");
    const nOk = approved.length;
    const nPend = all.filter((s) => s && s.status === "proposed").length;
    let stations = nOk ? `${nOk} stn approved` : "no approved stations";
    if (nPend) stations += ` · ${nPend} pending WTL`;

    const bag = loadStdworkBag();
    const cellKey = normalizeCellKey(name);
    const snaps = (bag.snapshots || []).filter((s) => {
      const c = normalizeCellKey(s.labels?.cell || s.hierarchy?.cellId);
      return c === cellKey;
    });
    let stdwork;
    if (nOk > 0) {
      let k = 0;
      approved.forEach((st) => {
        if (findSnapshotForStation(cell, { name: st.name || st.id })) k += 1;
      });
      stdwork = `stdwork: ${k}/${nOk} stations`;
    } else if (snaps.length) {
      stdwork = "stdwork: snapshot (unplaced)";
    } else {
      stdwork = "stdwork: none";
    }

    const pulse = getCellPulse(name);
    const mom = pulse && pulse.mom;
    let issues = "issues: —";
    if (mom && mom.openCount != null) {
      const n = Number(mom.openCount) || 0;
      issues = n > 0 ? `issues: ${n} open` : "issues: 0";
    }

    const fiveS = pulse && pulse.fiveS;
    let fiveClause = "5S: —";
    if (fiveS) {
      if (fiveS.auditInProgress || fiveS.status === "audit_open") {
        fiveClause = "5S: audit open";
      } else if (fiveS.status === "due") {
        fiveClause = "5S: due";
      } else if (fiveS.openTags > 0) {
        fiveClause = `5S: ${fiveS.openTags} tag${fiveS.openTags === 1 ? "" : "s"}`;
      } else if (fiveS.status === "clear") {
        fiveClause = "5S: clear";
      } else if (fiveS.lastScorePct != null) {
        fiveClause = `5S: ${fiveS.lastScorePct}%`;
      }
    }

    return `${name}: ${stations} · ${stdwork} · ${issues} · ${fiveClause}`;
  }

  function refreshAreaDirSentenceIfCell(cellName) {
    if (navView !== "area" || !selectedCellId) return;
    const cell = layout.cells.find((c) => c.id === selectedCellId);
    if (!cell) return;
    if (cellName && normalizeCellKey(cell.name) !== normalizeCellKey(cellName)) {
      return;
    }
    const hint = $("area-dir-hint");
    if (hint) hint.textContent = cellSentence(cell);
  }

  /** Demo pulse for tablet story when apps not yet opened. */
  function seedDemoPulse(cellName) {
    patchCellPulse(cellName, {
      fiveS: {
        status: "due",
        openTags: 1,
        openActions: 0,
        auditInProgress: false,
        lastScorePct: null,
        message: "Demo: audit due",
        producedAt: new Date().toISOString(),
      },
      mom: {
        openCount: 3,
        totalCount: 3,
        producedAt: new Date().toISOString(),
      },
    });
  }

  function wirePlantFactListener() {
    window.addEventListener("message", (ev) => {
      try {
        const data = ev.data;
        if (!data || data.type !== "plantforge.fact") return;
        const fact = data.fact;
        if (!fact) return;
        const src = data.source || fact.producedBy || "";
        if (src === "timetrack" || fact.factType === "stdwork.snapshot") {
          if (fact.factType === "stdwork.snapshot") ingestStdworkFact(fact);
          if (
            fact.factType === "stdwork.place_tree" ||
            fact.factType === "stdwork.station.proposed"
          ) {
            ingestPlaceTreeFact(fact);
          }
          return;
        }
        if (
          src === "5s-anchor" ||
          src === "5s" ||
          src === "moms-app" ||
          src === "mom" ||
          src === "ftq-app" ||
          src === "ftq" ||
          String(fact.factType || "").startsWith("fiveS") ||
          String(fact.factType || "").startsWith("issue") ||
          String(fact.factType || "") === "quality.ftq"
        ) {
          ingestPulseFact(fact);
          // Auth E: new issues / access requests → inbox for cell assignees
          const ft = String(fact.factType || "");
          const cellLabel =
            fact.labels?.cell ||
            fact.hierarchy?.cellLabel ||
            null;
          if (
            cellLabel &&
            (ft.includes("issue") ||
              ft === "mom.issue.opened" ||
              ft === "issue.opened" ||
              ft === "issue.summary")
          ) {
            pushPlantNotification({
              type: "mom.issue.opened",
              cellLabel,
              cellId: fact.hierarchy?.cellId || null,
              title: `Issue update · ${cellLabel}`,
              body:
                fact.message ||
                fact.summary ||
                "M.O.M. activity on this cell — open board.",
              href: `?cell=${encodeURIComponent(cellLabel)}&view=hub`,
            });
          }
          if (ft.includes("access") || ft === "access.requested") {
            pushPlantNotification({
              type: "access.requested",
              cellLabel: cellLabel || "Area",
              cellId: fact.hierarchy?.cellId || null,
              title: `Access request · ${cellLabel || "area"}`,
              body: fact.message || "Operator requested collaborative access.",
              href: cellLabel
                ? `?cell=${encodeURIComponent(cellLabel)}&view=hub`
                : null,
            });
          }
          // Refresh heat if issues/5s layer active
          if (
            navView === "map" &&
            (activeMapLayerId === "issues" || activeMapLayerId === "5s")
          ) {
            renderCells();
            renderMapLayerChrome();
          }
        }
      } catch (err) {
        console.warn("OpsHub plantforge.fact", err);
      }
    });
  }

  function defaultLayout() {
    return {
      schema: "OpsHubPlantLayout.v1",
      plantName: "Plant Floor",
      floorPlan: { kind: "url", src: DEFAULT_FLOOR },
      cells: [],
      updatedAt: new Date().toISOString(),
    };
  }

  function buildAsm05Cell() {
    return {
      id: "cell-asm05",
      name: "ASM05",
      polygon: [
        { x: 62, y: 28 },
        { x: 88, y: 28 },
        { x: 88, y: 52 },
        { x: 62, y: 52 },
      ],
      bbox: { minX: 62, minY: 28, maxX: 88, maxY: 52 },
      solidified: true,
      color: "#3dba7a",
      createdAt: new Date().toISOString(),
      stations: [
        defaultStation("Station 1", 150, 2),
        defaultStation("Station 2", 200, 3),
      ],
      fiveSOpsAssigned: 0,
      // Demo: 5 on hand covers St.1(2)+St.2(3); add 1 for 5S to show short
      availableOps: 5,
      outlineStatus: "approved",
    };
  }

  /** Second pilot cell for multi-TMO area assignment demos (Alex = 55 only). */
  function buildAsm55Cell() {
    return {
      id: "cell-asm55",
      name: "ASM55",
      polygon: [
        { x: 34, y: 28 },
        { x: 58, y: 28 },
        { x: 58, y: 52 },
        { x: 34, y: 52 },
      ],
      bbox: { minX: 34, minY: 28, maxX: 58, maxY: 52 },
      solidified: true,
      color: "#4dabf7",
      createdAt: new Date().toISOString(),
      stations: [defaultStation("Station 1", 100, 2)],
      fiveSOpsAssigned: 0,
      availableOps: 2,
      outlineStatus: "approved",
    };
  }

  function buildPlaceholderCell(name, box, color, status) {
    const { minX, minY, maxX, maxY } = box;
    return {
      id: `cell-${String(name).toLowerCase()}`,
      name,
      polygon: [
        { x: minX, y: minY },
        { x: maxX, y: minY },
        { x: maxX, y: maxY },
        { x: minX, y: maxY },
      ],
      bbox: { minX, minY, maxX, maxY },
      solidified: true,
      color: color || "#868e96",
      createdAt: new Date().toISOString(),
      stations: [],
      fiveSOpsAssigned: 0,
      availableOps: 0,
      outlineStatus: status || "draft",
    };
  }

  function buildWtlFiveCellLayout() {
    const L = defaultLayout();
    L.plantName = "Demo C · WTL five cells";
    L.cells = [
      buildPlaceholderCell("ASM02", { minX: 8, minY: 28, maxX: 32, maxY: 52 }, "#fab005", "draft"),
      buildAsm05Cell(),
      buildPlaceholderCell("ASM07", { minX: 8, minY: 54, maxX: 32, maxY: 78 }, "#ae3ec9", "draft"),
      buildPlaceholderCell("ASM11", { minX: 34, minY: 54, maxX: 58, maxY: 78 }, "#fd7e14", "draft"),
      buildAsm55Cell(),
    ];
    L.updatedAt = new Date().toISOString();
    return L;
  }

  /** Fresh golden-path layout (scenario pack body). */
  function buildGoldenPathLayout() {
    const L = defaultLayout();
    L.plantName = "Pilot Plant (demo)";
    L.cells = [buildAsm05Cell(), buildAsm55Cell()];
    L.updatedAt = new Date().toISOString();
    return L;
  }

  function buildGoldenPathScenarioPack() {
    return {
      schema: "PlantScenarioPack.v1",
      id: "golden-path-asm05",
      version: "1.0.0",
      title: "Golden path · ASM05",
      description:
        "Map cell ASM05 · St.1 demand 150 → 2 ops · St.2 demand 200 → 3 ops",
      createdAt: new Date().toISOString(),
      targets: {
        opshub: {
          layout: buildGoldenPathLayout(),
          stdworkSnapshots: [],
        },
      },
    };
  }

  function normalizeLayout(parsed) {
    if (!parsed || !parsed.floorPlan || !Array.isArray(parsed.cells)) {
      return defaultLayout();
    }
    parsed.schema = parsed.schema || "OpsHubPlantLayout.v1";
    parsed.cells.forEach((c) => {
      ensureCellStations(c);
      ensureCellGeometry(c);
      if (!c.outlineStatus) {
        c.outlineStatus = c.solidified ? "approved" : "draft";
      }
    });
    return parsed;
  }

  function readLayoutFromKey(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      return normalizeLayout(JSON.parse(raw));
    } catch {
      return null;
    }
  }

  function writeLayoutToKey(key, data) {
    data.updatedAt = new Date().toISOString();
    localStorage.setItem(key, JSON.stringify(data));
  }

  function getActiveMeta() {
    if (!registry) return null;
    return (
      registry.workspaces.find((w) => w.id === registry.activeId) ||
      registry.workspaces[0] ||
      null
    );
  }

  function isRealTest(meta) {
    const m = meta || getActiveMeta();
    return !!(m && (m.kind === "real-test" || m.id === REAL_TEST_ID));
  }

  function isDemo(meta) {
    return !isRealTest(meta);
  }

  function saveRegistry() {
    if (!registry) return;
    localStorage.setItem(REGISTRY_KEY, JSON.stringify(registry));
    try {
      const meta = getActiveMeta();
      localStorage.setItem(
        "plantforge.workspace.v1",
        JSON.stringify({
          schema: "PlantWorkspacePointer.v1",
          activeId: registry.activeId,
          kind: meta ? meta.kind : "demo",
          label: meta ? meta.label : "Demo",
          updatedAt: new Date().toISOString(),
        })
      );
    } catch (_) {}
  }

  function touchActiveMeta() {
    const meta = getActiveMeta();
    if (meta) meta.updatedAt = new Date().toISOString();
    saveRegistry();
  }

  /**
   * First-run + migrate legacy single-key layout.
   * Default active = demo golden path. Real Test holds migrated real data if any.
   */
  function ensureRegistry() {
    try {
      const raw = localStorage.getItem(REGISTRY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.workspaces) && parsed.activeId) {
          registry = parsed;
          // Ensure Real Test always exists
          if (!registry.workspaces.some((w) => w.id === REAL_TEST_ID)) {
            registry.workspaces.push({
              id: REAL_TEST_ID,
              kind: "real-test",
              label: "Real Test",
              scenarioId: null,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
            if (!readLayoutFromKey(layoutKey(REAL_TEST_ID))) {
              writeLayoutToKey(layoutKey(REAL_TEST_ID), defaultLayout());
            }
            saveRegistry();
          }
          ensureTesterDemoSlots();
          return;
        }
      }
    } catch (_) {}

    const now = new Date().toISOString();
    const legacy = readLayoutFromKey(LEGACY_LAYOUT_KEY);
    const hasLegacyCells = !!(legacy && legacy.cells && legacy.cells.length);

    registry = {
      schema: "PlantWorkspaceRegistry.v1",
      activeId: DEFAULT_DEMO_ID,
      workspaces: [
        {
          id: DEFAULT_DEMO_ID,
          kind: "demo",
          slot: "A",
          label: "Demo A · ASM05",
          scenarioId: "golden-path-asm05",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: REAL_TEST_ID,
          kind: "real-test",
          label: "Real Test",
          scenarioId: null,
          createdAt: now,
          updatedAt: now,
        },
      ],
    };

    // Demo always gets golden path on first registry create
    writeLayoutToKey(layoutKey(DEFAULT_DEMO_ID), buildGoldenPathLayout());
    writeLayoutToKey(
      stdworkKey(DEFAULT_DEMO_ID),
      { schema: "StdworkBag.v1", snapshots: [] }
    );

    // Real Test: preserve legacy layout if user had real map work; else empty
    if (hasLegacyCells) {
      writeLayoutToKey(layoutKey(REAL_TEST_ID), legacy);
    } else {
      writeLayoutToKey(layoutKey(REAL_TEST_ID), defaultLayout());
    }
    writeLayoutToKey(
      stdworkKey(REAL_TEST_ID),
      { schema: "StdworkBag.v1", snapshots: [] }
    );

    saveRegistry();
    ensureTesterDemoSlots();
  }

  function ensureTesterDemoSlots() {
    if (!registry) return;
    let changed = false;
    const now = new Date().toISOString();
    TESTER_SLOTS.forEach((slot) => {
      let existing = registry.workspaces.find(
        (w) => w.id === slot.id || w.slot === slot.slot
      );
      if (existing) {
        if (!existing.slot) {
          existing.slot = slot.slot;
          changed = true;
        }
        if (
          slot.slot === "A" &&
          existing.label === "Golden path · ASM05"
        ) {
          existing.label = slot.label;
          changed = true;
        }
        if (slot.slot === "C") {
          const cur = readLayoutFromKey(layoutKey(existing.id));
          if (!cur || !(cur.cells && cur.cells.length)) {
            writeLayoutToKey(layoutKey(existing.id), buildWtlFiveCellLayout());
            changed = true;
          }
        }
        return;
      }
      const entry = {
        id: slot.id,
        kind: "demo",
        slot: slot.slot,
        label: slot.label,
        scenarioId: slot.golden ? "golden-path-asm05" : null,
        createdAt: now,
        updatedAt: now,
      };
      let data;
      if (slot.golden) data = buildGoldenPathLayout();
      else if (slot.slot === "C") data = buildWtlFiveCellLayout();
      else {
        data = defaultLayout();
        data.plantName = slot.label;
      }
      writeLayoutToKey(layoutKey(slot.id), data);
      writeLayoutToKey(stdworkKey(slot.id), {
        schema: "StdworkBag.v1",
        snapshots: [],
      });
      registry.workspaces.push(entry);
      changed = true;
    });
    if (changed) saveRegistry();
  }

  function loadLayoutForActive() {
    const id = registry.activeId;
    let data = readLayoutFromKey(layoutKey(id));
    if (!data) {
      data = isRealTest() ? defaultLayout() : buildGoldenPathLayout();
      writeLayoutToKey(layoutKey(id), data);
    }
    return data;
  }

  function saveLayout() {
    if (!layout || !registry) return;
    layout.updatedAt = new Date().toISOString();
    writeLayoutToKey(layoutKey(registry.activeId), layout);
    touchActiveMeta();
    try {
      localStorage.setItem(
        "plantforge.layout.v1",
        JSON.stringify({
          schema: "PlantLayout.v1",
          plantId: "plant-local",
          displayName: layout.plantName,
          workspaceId: registry.activeId,
          workspaceKind: getActiveMeta()?.kind || "demo",
          updatedAt: layout.updatedAt,
          floorPlan: layout.floorPlan,
          cells: layout.cells,
        })
      );
      // Keep legacy key in sync with active (compat only — primary is namespaced)
      localStorage.setItem(LEGACY_LAYOUT_KEY, JSON.stringify(layout));
    } catch (_) {}
  }

  /** Golden-path pilot into current workspace (demo preferred). */
  function seedGoldenPathPilot(opts) {
    const force = !!(opts && opts.force);
    if (isRealTest() && !force) {
      toast("Switch to a Demo workspace to load golden path (Real Test stays clean)");
      return null;
    }
    if (force && isRealTest()) {
      if (
        !confirm(
          "Load golden path DEMO data into Real Test? This overwrites Real Test layout."
        )
      ) {
        return null;
      }
    }

    const golden = buildGoldenPathLayout();
    // Merge: replace or ensure ASM05
    const existing = layout.cells.find(
      (c) => String(c.name).toUpperCase() === "ASM05"
    );
    if (existing && !force) {
      ensureCellStations(existing);
      if (existing.stations[0] && !existing.stations[0].demand) {
        existing.stations[0].name = "Station 1";
        existing.stations[0].demand = 150;
        existing.stations[0].opsNeeded = 2;
      }
      if (existing.stations[1] && !existing.stations[1].demand) {
        existing.stations[1].name = "Station 2";
        existing.stations[1].demand = 200;
        existing.stations[1].opsNeeded = 3;
      }
      saveLayout();
      return existing;
    }

    if (force) {
      layout = golden;
      const meta = getActiveMeta();
      if (meta && isDemo(meta)) {
        meta.scenarioId = "golden-path-asm05";
        if (!meta.label || meta.label.startsWith("Demo ")) {
          meta.label = "Golden path · ASM05";
        }
      }
      saveLayout();
      return layout.cells[0];
    }

    layout.cells = layout.cells.filter(
      (c) => String(c.name).toUpperCase() !== "ASM05"
    );
    const cell = buildAsm05Cell();
    layout.cells.push(cell);
    if (!layout.plantName || layout.plantName === "Plant Floor") {
      layout.plantName = "Pilot Plant (demo)";
    }
    const meta = getActiveMeta();
    if (meta && isDemo(meta)) meta.scenarioId = "golden-path-asm05";
    saveLayout();
    return cell;
  }

  function switchWorkspace(wsId) {
    if (!registry || registry.activeId === wsId) return;
    const meta = registry.workspaces.find((w) => w.id === wsId);
    if (!meta) {
      toast("Workspace not found");
      return;
    }
    // Persist current first (full bag: layout already; PlaceTree in memory)
    saveLayout();
    registry.activeId = wsId;
    saveRegistry();
    layout = loadLayoutForActive();
    loadPlaceTreesForWorkspace(wsId);
    selectedCellId = null;
    draftPoints = [];
    defineActive = false;
    updateWorkspaceChrome();
    renderFloorImage();
    setDefineActive(false);
    showView("map");
    renderCells();
    toast(
      isRealTest(meta)
        ? "Switched to REAL TEST"
        : `Demo: ${meta.label}`
    );
  }

  function createNewDemo(label, options) {
    const opts = options || {};
    const id = uid("demo");
    const now = new Date().toISOString();
    const name =
      (label && String(label).trim()) ||
      `Demo ${registry.workspaces.filter((w) => w.kind === "demo").length + 1}`;
    const entry = {
      id,
      kind: "demo",
      slot: opts.slot || null,
      label: name,
      scenarioId: opts.scenarioId || null,
      createdAt: now,
      updatedAt: now,
    };
    let data;
    if (opts.cloneLayout) {
      data = JSON.parse(JSON.stringify(opts.cloneLayout));
    } else if (opts.golden) {
      data = buildGoldenPathLayout();
      entry.scenarioId = "golden-path-asm05";
    } else {
      data = defaultLayout();
      data.plantName = name;
    }
    writeLayoutToKey(layoutKey(id), data);
    writeLayoutToKey(stdworkKey(id), {
      schema: "StdworkBag.v1",
      snapshots: opts.stdworkSnapshots || [],
    });
    if (opts.cloneFromId) {
      copyWorkspaceBag(opts.cloneFromId, id);
      writeLayoutToKey(layoutKey(id), data);
      if (opts.stdworkSnapshots) {
        writeLayoutToKey(stdworkKey(id), {
          schema: "StdworkBag.v1",
          snapshots: opts.stdworkSnapshots,
        });
      }
    }
    registry.workspaces.push(entry);
    registry.activeId = id;
    saveRegistry();
    layout = loadLayoutForActive();
    loadPlaceTreesForWorkspace(id);
    selectedCellId = null;
    updateWorkspaceChrome();
    renderFloorImage();
    renderCells();
    showView("map");
    return entry;
  }

  function duplicateCurrentWorkspace() {
    const meta = getActiveMeta();
    if (!meta) return;
    const base = isRealTest(meta)
      ? `Copy of Real Test`
      : `Copy of ${meta.label}`;
    const label = prompt("Name for the new demo", base);
    if (label == null) return;
    const trimmed = label.trim();
    if (!trimmed) return;
    // Always duplicate into a demo (even if source is Real Test)
    createNewDemo(trimmed, {
      cloneLayout: layout,
      cloneFromId: meta.id,
      scenarioId: meta.scenarioId || null,
    });
    toast(`Created demo “${trimmed}”`);
    renderDataPanel();
  }

  function renameActiveWorkspace() {
    const meta = getActiveMeta();
    if (!meta) return;
    if (isRealTest(meta)) {
      toast("Real Test label is fixed");
      return;
    }
    const name = prompt("Demo name", meta.label);
    if (name == null) return;
    const trimmed = name.trim();
    if (!trimmed) return;
    meta.label = trimmed;
    meta.updatedAt = new Date().toISOString();
    saveRegistry();
    updateWorkspaceChrome();
    renderDataPanel();
    toast("Renamed");
  }

  function deleteActiveDemo() {
    const meta = getActiveMeta();
    if (!meta) return;
    if (isRealTest(meta)) {
      toast("Cannot delete Real Test — switch to a demo first");
      return;
    }
    if (meta.slot && TESTER_SLOTS.some((s) => s.slot === meta.slot)) {
      toast("Tester slots A–D stay. Use Reset this demo, or duplicate then delete the copy.");
      return;
    }
    const demos = registry.workspaces.filter((w) => w.kind === "demo");
    if (demos.length <= 1) {
      toast("Keep at least one demo workspace");
      return;
    }
    if (!confirm(`Delete demo “${meta.label}”? This cannot be undone.`)) return;
    const id = meta.id;
    registry.workspaces = registry.workspaces.filter((w) => w.id !== id);
    wipeWorkspaceBag(id);
    registry.activeId = DEFAULT_DEMO_ID;
    if (!registry.workspaces.some((w) => w.id === registry.activeId)) {
      registry.activeId = registry.workspaces.find((w) => w.kind === "demo").id;
    }
    saveRegistry();
    layout = loadLayoutForActive();
    loadPlaceTreesForWorkspace(registry.activeId);
    selectedCellId = null;
    updateWorkspaceChrome();
    renderFloorImage();
    renderCells();
    showView("map");
    renderDataPanel();
    toast("Demo deleted");
  }

  function resetActiveDemo() {
    const meta = getActiveMeta();
    if (!meta || isRealTest(meta)) {
      toast("Reset applies to demos only");
      return;
    }
    if (
      !confirm(
        `Reset “${meta.label}” to golden path ASM05? Current demo layout will be replaced.`
      )
    ) {
      return;
    }
    layout = buildGoldenPathLayout();
    meta.scenarioId = "golden-path-asm05";
    meta.updatedAt = new Date().toISOString();
    writeLayoutToKey(stdworkKey(meta.id), {
      schema: "StdworkBag.v1",
      snapshots: [],
    });
    writePlaceTrees(meta.id, { ASM05: PLACE_TREE_ASM05 });
    loadPlaceTreesForWorkspace(meta.id);
    saveLayout();
    selectedCellId = null;
    updateWorkspaceChrome();
    renderFloorImage();
    renderCells();
    showView("map");
    renderDataPanel();
    toast("Demo reset to golden path");
  }

  function exportActiveWorkspace() {
    const meta = getActiveMeta();
    if (!meta) return;
    let stdwork = { schema: "StdworkBag.v1", snapshots: [] };
    try {
      const raw = localStorage.getItem(stdworkKey(meta.id));
      if (raw) stdwork = JSON.parse(raw);
    } catch (_) {}
    loadRoster();
    const bag = {
      schema: "PlantWorkspaceExport.v1",
      exportedAt: new Date().toISOString(),
      workspace: {
        id: meta.id,
        kind: meta.kind,
        label: meta.label,
        scenarioId: meta.scenarioId || null,
        slot: meta.slot || null,
      },
      layout: layout,
      stdworkSnapshots: stdwork.snapshots || [],
      roster: roster
        ? JSON.parse(JSON.stringify(roster))
        : { schema: "PlantRoster.v1", users: [] },
      notifications: loadNotifBag(),
      pulse: loadPulseBag(),
      placeTrees: dumpPlaceTrees(meta.id),
      snapshots: Array.isArray(meta.snapshots) ? meta.snapshots : [],
    };
    try {
      localStorage.setItem(LAST_EXPORT_KEY, JSON.stringify(bag));
    } catch (_) {}
    const blob = new Blob([JSON.stringify(bag, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    const safe = String(meta.label || meta.id)
      .replace(/[^a-z0-9]+/gi, "_")
      .slice(0, 40);
    a.href = URL.createObjectURL(blob);
    a.download = `opshub-${meta.kind}-${safe}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast("Workspace exported");
  }

  function importWorkspaceFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        applyImportPayload(data);
      } catch (err) {
        console.error(err);
        toast("Invalid JSON file");
      }
    };
    reader.readAsText(file);
  }

  function applyImportPayload(data) {
    if (!data || typeof data !== "object") {
      toast("Invalid pack");
      return;
    }

    // Scenario pack
    if (data.schema === "PlantScenarioPack.v1") {
      const layoutData =
        (data.targets &&
          data.targets.opshub &&
          data.targets.opshub.layout) ||
        null;
      if (!layoutData) {
        toast("Pack has no OpsHub layout");
        return;
      }
      const label =
        data.title || data.id || `Imported ${new Date().toLocaleDateString()}`;
      createNewDemo(label, {
        cloneLayout: normalizeLayout(JSON.parse(JSON.stringify(layoutData))),
        scenarioId: data.id || null,
        stdworkSnapshots:
          (data.targets.opshub && data.targets.opshub.stdworkSnapshots) || [],
      });
      toast(`Imported scenario “${label}” as new demo`);
      renderDataPanel();
      return;
    }

    // Workspace export
    if (data.schema === "PlantWorkspaceExport.v1") {
      const allowReal = !!$("ws-import-real-test")?.checked;
      const srcKind = data.workspace && data.workspace.kind;
      const layoutData = normalizeLayout(
        JSON.parse(JSON.stringify(data.layout || defaultLayout()))
      );
      const snaps = data.stdworkSnapshots || [];

      if (srcKind === "real-test" && allowReal) {
        if (
          !confirm(
            "Overwrite REAL TEST layout with imported file? This cannot be undone."
          )
        ) {
          return;
        }
        saveLayout();
        registry.activeId = REAL_TEST_ID;
        saveRegistry();
        layout = layoutData;
        writeLayoutToKey(stdworkKey(REAL_TEST_ID), {
          schema: "StdworkBag.v1",
          snapshots: snaps,
        });
        saveLayout();
        selectedCellId = null;
        updateWorkspaceChrome();
        renderFloorImage();
        renderCells();
        showView("map");
        renderDataPanel();
        toast("Real Test replaced from import");
        return;
      }

      const label =
        (data.workspace && data.workspace.label) ||
        `Imported ${new Date().toLocaleDateString()}`;
      createNewDemo(label + " (import)", {
        cloneLayout: layoutData,
        scenarioId: (data.workspace && data.workspace.scenarioId) || null,
        stdworkSnapshots: snaps,
      });
      // Auth D/E: apply roster + notifs onto the new active demo
      if (data.roster && Array.isArray(data.roster.users)) {
        roster = data.roster;
        saveRoster();
      }
      if (data.notifications && Array.isArray(data.notifications.items)) {
        saveNotifBag(data.notifications);
      }
      if (data.pulse) {
        try {
          savePulseBag(data.pulse);
        } catch (_) {}
      }
      if (data.placeTrees) {
        writePlaceTrees(registry.activeId, data.placeTrees);
        loadPlaceTreesForWorkspace(registry.activeId);
      }
      toast("Imported as new demo");
      renderDataPanel();
      return;
    }

    // Bare layout object
    if (data.floorPlan && Array.isArray(data.cells)) {
      createNewDemo(`Imported layout`, {
        cloneLayout: normalizeLayout(JSON.parse(JSON.stringify(data))),
      });
      toast("Imported layout as new demo");
      renderDataPanel();
      return;
    }

    toast("Unrecognized file (need PlantWorkspaceExport or ScenarioPack)");
  }

  function updateWorkspaceChrome() {
    const meta = getActiveMeta();
    const badge = $("workspace-badge");
    const brand = $("brand-sub");
    const plant = (layout && layout.plantName) || "Plant Floor";
    if (brand) {
      brand.textContent = meta
        ? `${plant} · ${isRealTest(meta) ? "Real Test" : meta.label}`
        : plant;
    }
    if (badge && meta) {
      badge.classList.toggle("demo", isDemo(meta));
      badge.classList.toggle("real-test", isRealTest(meta));
      badge.textContent = isRealTest(meta)
        ? "REAL TEST"
        : `DEMO · ${meta.label}`;
      badge.title = isRealTest(meta)
        ? "Real Test workspace — isolated. Menu rack or Admin → Data to switch."
        : `Demo: ${meta.label}. Menu rack or Admin → Data to switch.`;
    }
    const ver = $("opshub-version");
    if (ver) {
      ver.textContent = `v${OPSHUB_VERSION} · ${OPSHUB_VERSION_KIND}`;
      ver.title = "OpsHub changelog — products/plantforge/ops-hub/CHANGELOG.md";
    }
    document.body.classList.toggle("ws-real-test", isRealTest(meta));
    document.body.classList.toggle("ws-demo", isDemo(meta));
    fillWorkspaceSelects();
  }

  function workspaceOptionHtml() {
    if (!registry) return "";
    const demos = registry.workspaces.filter((w) => w.kind === "demo");
    const real = registry.workspaces.find((w) => w.id === REAL_TEST_ID);
    const opts = [];
    TESTER_SLOTS.forEach((slot) => {
      const w = demos.find((d) => d.slot === slot.slot || d.id === slot.id);
      if (!w) return;
      opts.push(
        `<option value="${escapeHtml(w.id)}" ${
          w.id === registry.activeId ? "selected" : ""
        }>${escapeHtml(w.label)}</option>`
      );
    });
    demos
      .filter((w) => !TESTER_SLOTS.some((s) => s.slot === w.slot || s.id === w.id))
      .forEach((w) => {
        opts.push(
          `<option value="${escapeHtml(w.id)}" ${
            w.id === registry.activeId ? "selected" : ""
          }>DEMO · ${escapeHtml(w.label)}</option>`
        );
      });
    if (real) {
      opts.push(
        `<option value="${escapeHtml(real.id)}" ${
          real.id === registry.activeId ? "selected" : ""
        }>REAL TEST</option>`
      );
    }
    return opts.join("");
  }

  function fillWorkspaceSelects() {
    const html = workspaceOptionHtml();
    ["workspace-select", "ws-quick-select"].forEach((id) => {
      const el = $(id);
      if (el) el.innerHTML = html;
    });
  }

  function renderDataPanel() {
    const metaEl = $("workspace-meta");
    const rack = $("demo-rack");
    if (!registry) return;
    fillWorkspaceSelects();

    const demos = registry.workspaces.filter((w) => w.kind === "demo");
    const meta = getActiveMeta();
    if (rack) {
      rack.innerHTML = TESTER_SLOTS.map((slot) => {
        const w = demos.find((d) => d.slot === slot.slot || d.id === slot.id);
        if (!w) return "";
        const on = w.id === registry.activeId;
        return `<button type="button" class="demo-rack-btn${
          on ? " is-active" : ""
        }" data-ws-id="${escapeHtml(w.id)}">${escapeHtml(
          slot.slot
        )}<span>${escapeHtml(w.label.replace(/^Demo [A-D] · /, ""))}</span></button>`;
      }).join("");
    }
    if (metaEl && meta) {
      const cellCount = (layout && layout.cells && layout.cells.length) || 0;
      const slotNote = meta.slot
        ? ` Tester slot ${meta.slot} — cannot delete (reset or duplicate).`
        : " Extra demo — safe to delete.";
      metaEl.innerHTML = isRealTest(meta)
        ? `<strong>REAL TEST</strong> — isolated plant data for real trials on this device.
           <br />Cells: ${cellCount} · Not auto-seeded with golden path fiction.
           <br /><span style="color:var(--muted)">Demos never write here unless you import with the dangerous checkbox.</span>`
        : `<strong>DEMO · ${escapeHtml(meta.label)}</strong>
           <br />Cells: ${cellCount}${
            meta.scenarioId
              ? ` · Scenario: ${escapeHtml(meta.scenarioId)}`
              : ""
          }
           <br />${slotNote}`;
    }

    const delBtn = $("btn-ws-delete");
    const resetBtn = $("btn-ws-reset-demo");
    const renameBtn = $("btn-ws-rename");
    const lockedSlot = !!(meta && meta.slot);
    if (delBtn)
      delBtn.disabled =
        isRealTest(meta) || lockedSlot || demos.length <= 1;
    if (resetBtn) resetBtn.disabled = isRealTest(meta);
    if (renameBtn) renameBtn.disabled = isRealTest(meta);

    const restoreBtn = $("btn-ws-restore-export");
    if (restoreBtn) {
      restoreBtn.disabled = !localStorage.getItem(LAST_EXPORT_KEY);
    }

    const newTabPref = $("pref-open-new-tab");
    if (newTabPref) newTabPref.checked = preferNewTabOpen();
  }

  function restoreLastExport() {
    const raw = localStorage.getItem(LAST_EXPORT_KEY);
    if (!raw) {
      toast("No last export on this device — export a workspace first");
      return;
    }
    try {
      applyImportPayload(JSON.parse(raw));
    } catch (err) {
      console.error(err);
      toast("Last export is unreadable");
    }
  }

  function getSelectedCell() {
    if (!selectedCellId) return null;
    const cell = layout.cells.find((c) => c.id === selectedCellId);
    return cell ? ensureCellStations(cell) : null;
  }

  /**
   * Area staffing roll-up:
   * available = ops on hand this shift
   * required  = station ops needed + 5S audit ops
   * placed    = station ops placed (stations only)
   * committed = placed + 5S (using people from the available pool)
   */
  function staffingSummary(cell) {
    ensureCellStations(cell);
    let needed = 0;
    let placed = 0;
    cell.stations.forEach((s) => {
      if (!s.opsNeededManual) recomputeStationOpsNeeded(s);
      needed += Number(s.opsNeeded) || 0;
      placed += Number(s.opsPlaced) || 0;
    });
    const fiveS = Number(cell.fiveSOpsAssigned) || 0;
    const available = Math.max(0, Number(cell.availableOps) || 0);
    const required = needed + fiveS;
    const committed = placed + fiveS;
    const free = Math.max(0, available - committed);
    const vsRequired = available - required; // + surplus, − short
    const overPlaced = Math.max(0, committed - available);
    return {
      needed,
      placed,
      fiveS,
      available,
      required,
      committed,
      free,
      vsRequired,
      overPlaced,
      stations: cell.stations,
    };
  }

  function staffBalanceTone(sum) {
    if (sum.required === 0 && sum.available === 0) return "muted";
    if (sum.available === 0 && sum.required > 0) return "warn";
    if (sum.vsRequired < 0) return "short";
    if (sum.overPlaced > 0) return "warn";
    if (sum.vsRequired === 0 && sum.committed >= sum.required) return "ok";
    if (sum.vsRequired > 0) return "ok";
    return "muted";
  }

  function staffBalanceLabel(sum) {
    if (sum.required === 0 && sum.available === 0) {
      return "Set available headcount and station demand";
    }
    if (sum.available === 0 && sum.required > 0) {
      return `Need ${sum.required} ops — set available headcount`;
    }
    if (sum.vsRequired < 0) {
      return `Short ${Math.abs(sum.vsRequired)} op(s) vs required`;
    }
    if (sum.overPlaced > 0) {
      return `Over-placed by ${sum.overPlaced} (more assigned than available)`;
    }
    if (sum.vsRequired === 0) {
      return sum.committed >= sum.required
        ? "Balanced — available matches required"
        : "Headcount matches required — place remaining ops";
    }
    return `+${sum.vsRequired} spare vs required`;
  }

  /** HTML for Available Staff card (hub + staff board). */
  function availableStaffCardHtml(cell, opts) {
    const options = opts || {};
    const editable = !!options.editable;
    const sum = staffingSummary(cell);
    const tone = staffBalanceTone(sum);
    const balance = staffBalanceLabel(sum);
    const availInput = editable
      ? `<label class="avail-headcount">Operators on hand
          <input type="number" id="available-ops-input" min="0" step="1" value="${sum.available}" />
        </label>`
      : `<div class="avail-stat">
          <span class="avail-stat-val">${sum.available}</span>
          <span class="avail-stat-lbl">Available</span>
        </div>`;

    return `
      <article class="staff-card avail-staff-card tone-${tone}">
        <h3>Available Staff</h3>
        <p class="help" style="margin-top:0">
          Headcount for this cell/shift vs what stations (+ 5S) require.
        </p>
        <div class="avail-grid">
          ${availInput}
          <div class="avail-stat">
            <span class="avail-stat-val">${sum.required}</span>
            <span class="avail-stat-lbl">Required</span>
            <span class="avail-stat-sub">${sum.needed} stn${
              sum.fiveS ? ` + ${sum.fiveS} 5S` : ""
            }</span>
          </div>
          <div class="avail-stat">
            <span class="avail-stat-val">${sum.committed}</span>
            <span class="avail-stat-lbl">Assigned</span>
            <span class="avail-stat-sub">${sum.placed} placed${
              sum.fiveS ? ` + ${sum.fiveS} 5S` : ""
            }</span>
          </div>
          <div class="avail-stat">
            <span class="avail-stat-val">${sum.free}</span>
            <span class="avail-stat-lbl">Free to place</span>
          </div>
        </div>
        <p class="avail-balance tone-${tone}">${escapeHtml(balance)}</p>
        ${
          !editable
            ? `<button type="button" class="btn btn-primary" id="hub-open-staff" style="margin-top:0.5rem;width:100%">
                Open Staff board
              </button>`
            : ""
        }
      </article>`;
  }

  async function loadTools() {
    try {
      const res = await fetch("tools.json", { cache: "no-store" });
      if (!res.ok) throw new Error("tools fetch failed");
      const data = await res.json();
      tools = Array.isArray(data.tools) ? data.tools : [];
    } catch {
      tools = [
        {
          id: "timetrack",
          displayName: "TimeTrack",
          oneLiner: "TimeTrack · time study",
          href: DEFAULT_TIMETRACK_URL,
          hrefCloud: TIMETRACK_CLOUD_URL,
          status: "active",
          icon: "⏱",
          goldenPath: 1,
        },
        {
          id: "staffing",
          displayName: "OpsMap · Staff",
          oneLiner: "Demand → place ops",
          href: "internal:staffing",
          status: "active",
          icon: "👥",
          goldenPath: 2,
        },
        {
          id: "5s-anchor",
          displayName: "5S Anchor",
          oneLiner: "5S audits",
          href: "http://127.0.0.1:5175/",
          status: "demo",
          icon: "5",
          goldenPath: 3,
        },
        {
          id: "moms-app",
          displayName: "M.O.M.'s App",
          oneLiner: "Issues tracking",
          href: "http://127.0.0.1:5176/",
          status: "demo",
          icon: "⚠",
          goldenPath: 4,
        },
        {
          id: "ftq-app",
          displayName: "FTQ",
          oneLiner: "First-time quality",
          href: "http://127.0.0.1:5177/",
          status: "demo",
          icon: "✓",
          goldenPath: 5,
        },
      ];
    }
  }

  // ── geometry ─────────────────────────────────────────────
  function clientToPct(clientX, clientY) {
    const frame = $("map-frame");
    const rect = frame.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
    return {
      x: Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)),
      y: Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100)),
    };
  }

  function pctToSvg(p) {
    return `${p.x},${p.y}`;
  }

  function dist(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.hypot(dx, dy);
  }

  /** Ramer–Douglas–Peucker simplification on percent points */
  function simplifyRdp(points, epsilon) {
    if (points.length < 3) return points.slice();
    let maxDist = 0;
    let idx = 0;
    const end = points.length - 1;
    for (let i = 1; i < end; i++) {
      const d = perpDist(points[i], points[0], points[end]);
      if (d > maxDist) {
        maxDist = d;
        idx = i;
      }
    }
    if (maxDist > epsilon) {
      const left = simplifyRdp(points.slice(0, idx + 1), epsilon);
      const right = simplifyRdp(points.slice(idx), epsilon);
      return left.slice(0, -1).concat(right);
    }
    return [points[0], points[end]];
  }

  function perpDist(p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    if (dx === 0 && dy === 0) return dist(p, a);
    const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy);
    const proj = {
      x: a.x + t * dx,
      y: a.y + t * dy,
    };
    return dist(p, proj);
  }

  function pointInPolygon(pt, polygon) {
    // ray casting
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x;
      const yi = polygon[i].y;
      const xj = polygon[j].x;
      const yj = polygon[j].y;
      const intersect =
        yi > pt.y !== yj > pt.y &&
        pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 0.0) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function centroid(polygon) {
    let x = 0;
    let y = 0;
    const n = polygon.length || 1;
    for (const p of polygon) {
      x += p.x;
      y += p.y;
    }
    return { x: x / n, y: y / n };
  }

  /** Axis-aligned bounds in percent (viewBox 0–100). */
  function polygonBounds(polygon) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of polygon) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
    return {
      minX,
      minY,
      maxX,
      maxY,
      width: Math.max(0.01, maxX - minX),
      height: Math.max(0.01, maxY - minY),
    };
  }

  /** Z0: chip-only cells get a bbox polygon so Z1 zoom can crop. */
  function ensureCellGeometry(cell) {
    if (!cell) return cell;
    if (Array.isArray(cell.polygon) && cell.polygon.length >= 3) {
      if (!cell.bbox) cell.bbox = polygonBounds(cell.polygon);
      return cell;
    }
    const b = cell.bbox;
    if (b && b.minX != null && b.maxX != null) {
      cell.polygon = [
        { x: b.minX, y: b.minY },
        { x: b.maxX, y: b.minY },
        { x: b.maxX, y: b.maxY },
        { x: b.minX, y: b.maxY },
      ];
    }
    return cell;
  }

  function defaultOpsHomeView() {
    if (mapDepth === "station" || navView === "station") return "station";
    if (mapDepth === "stations") return "stations";
    if (navView === "area" || mapDepth === "zoom") return "area";
    return "area";
  }

  function clearAreaZoom() {
    const frame = $("map-frame");
    const scroller = $("map-scroller");
    if (scroller) scroller.classList.remove("area-zoom");
    if (frame) {
      frame.classList.remove("area-zoom");
      frame.style.transform = "";
      frame.style.transformOrigin = "";
    }
  }

  /** Crop bounds for directory canvas (percent of plant floor). */
  function cellCropBounds(cell) {
    ensureCellGeometry(cell);
    const bounds = polygonBounds(cell.polygon);
    const padPct = 3;
    const minX = Math.max(0, bounds.minX - padPct);
    const minY = Math.max(0, bounds.minY - padPct);
    const maxX = Math.min(100, bounds.maxX + padPct);
    const maxY = Math.min(100, bounds.maxY + padPct);
    return {
      minX,
      minY,
      maxX,
      maxY,
      width: Math.max(6, maxX - minX),
      height: Math.max(6, maxY - minY),
    };
  }

  /**
   * Paint a dedicated area-directory map: the defined cell crop, not the plant floor.
   */
  function paintAreaDirectoryMap(cell) {
    const canvas = $("area-dir-canvas");
    const host = $("area-dir-stage");
    const src = $("floor-img");
    if (!canvas || !host || !cell) return;
    ensureCellGeometry(cell);
    if (!cell.polygon || cell.polygon.length < 3) return;
    const crop = cellCropBounds(cell);
    const hostW = Math.max(1, host.clientWidth);
    const hostH = Math.max(1, host.clientHeight);
    const cropAspect = crop.width / crop.height;
    const hostAspect = hostW / hostH;
    let dw;
    let dh;
    if (hostAspect > cropAspect) {
      dh = hostH;
      dw = dh * cropAspect;
    } else {
      dw = hostW;
      dh = dw / cropAspect;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(dw * dpr));
    canvas.height = Math.max(1, Math.round(dh * dpr));
    canvas.style.width = `${dw}px`;
    canvas.style.height = `${dh}px`;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, dw, dh);

    const imgW = src && src.naturalWidth ? src.naturalWidth : 0;
    const imgH = src && src.naturalHeight ? src.naturalHeight : 0;
    ctx.save();
    ctx.beginPath();
    cell.polygon.forEach((p, i) => {
      const x = ((p.x - crop.minX) / crop.width) * dw;
      const y = ((p.y - crop.minY) / crop.height) * dh;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.clip();
    if (imgW && imgH) {
      ctx.drawImage(
        src,
        (crop.minX / 100) * imgW,
        (crop.minY / 100) * imgH,
        (crop.width / 100) * imgW,
        (crop.height / 100) * imgH,
        0,
        0,
        dw,
        dh
      );
    } else {
      ctx.fillStyle = "#1a2420";
      ctx.fillRect(0, 0, dw, dh);
    }
    ctx.restore();
    ctx.beginPath();
    cell.polygon.forEach((p, i) => {
      const x = ((p.x - crop.minX) / crop.width) * dw;
      const y = ((p.y - crop.minY) / crop.height) * dh;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    const layerEntry = getMapLayerEntry(activeMapLayerId);
    const heatOn = layerEntry && layerEntry.paintMode === "heat";
    const feed = heatOn
      ? activeMapLayerFeed || refreshActiveMapLayerFeed()
      : null;
    const paint = heatOn ? paintForCell(cell, layerEntry, feed) : null;
    ctx.strokeStyle =
      (paint && paint.color) || cell.color || "#3dba7a";
    ctx.lineWidth = 3;
    ctx.stroke();
    if (heatOn && paint && paint.color) {
      const a =
        paint.intensity != null
          ? Math.min(0.5, Math.max(0.14, Number(paint.intensity)))
          : 0.32;
      ctx.fillStyle = colorWithAlpha(paint.color, a);
      ctx.fill();
    }

    const overlay = $("area-dir-stations");
    if (overlay) {
      const hostRect = host.getBoundingClientRect();
      const canvasRect = canvas.getBoundingClientRect();
      overlay.style.left = `${canvasRect.left - hostRect.left}px`;
      overlay.style.top = `${canvasRect.top - hostRect.top}px`;
      overlay.style.width = `${canvasRect.width}px`;
      overlay.style.height = `${canvasRect.height}px`;
      overlay.style.right = "auto";
      overlay.style.bottom = "auto";
    }
  }

  function pinButtonHtml(t, cell) {
    const internal = t.href === "internal:staffing" || t.id === "staffing";
    const live = internal || (t.href && t.status !== "planned");
    return `<button type="button" class="area-dir-pin" data-tool="${escapeHtml(
      t.id
    )}" ${live ? "" : "disabled"} title="${escapeHtml(t.displayName || t.id)} · ${escapeHtml(
      cell.name
    )}"><span class="pin-icon" aria-hidden="true">${escapeHtml(
      t.icon || "·"
    )}</span>${escapeHtml(t.displayName || t.id)}</button>`;
  }

  function renderAreaDirectoryPins(cell) {
    const left = $("area-dir-rail-start");
    const right = $("area-dir-rail-end");
    if (!left || !right) return;
    const ordered = (tools || []).slice().sort((a, b) => {
      const ga = a.goldenPath || 99;
      const gb = b.goldenPath || 99;
      return ga - gb;
    });
    const mid = Math.ceil(ordered.length / 2);
    const startTools = ordered.slice(0, mid);
    const endTools = ordered.slice(mid);
    left.innerHTML = startTools.map((t) => pinButtonHtml(t, cell)).join("");
    right.innerHTML = endTools.map((t) => pinButtonHtml(t, cell)).join("");
    [left, right].forEach((root) => {
      root.querySelectorAll(".area-dir-pin[data-tool]").forEach((btn) => {
        btn.addEventListener("click", () => {
          openTool(btn.getAttribute("data-tool"), resolveToolCell(cell));
        });
      });
    });
  }

  function renderAreaDirectory(cell) {
    if (!cell) return;
    const label = $("area-dir-label");
    const hint = $("area-dir-hint");
    if (label) label.textContent = `Directory · ${cell.name}`;
    if (hint) hint.textContent = cellSentence(cell);
    paintAreaDirectoryMap(cell);
    renderAreaDirectoryPins(cell);
    renderAreaDirectoryStations(cell);
    updateSessionChrome();
  }

  function renderAreaDirectoryStations(cell) {
    const root = $("area-dir-stations");
    if (!root) return;
    const nodes = directoryStationsForCell(cell);
    if (!nodes.length) {
      root.innerHTML = "";
      return;
    }
    const layerEntry = getMapLayerEntry(activeMapLayerId);
    const heatOn = layerEntry && layerEntry.paintMode === "heat";
    const feed = heatOn
      ? activeMapLayerFeed || refreshActiveMapLayerFeed()
      : null;
    root.innerHTML = nodes
      .map((st) => {
        const pending = st.status === "proposed" ? " is-pending" : "";
        const n = (st.methods || []).length;
        const paint = heatOn
          ? paintForStation(
              cell,
              { id: st.stationId, name: st.stationLabel },
              layerEntry,
              feed
            )
          : null;
        const heatClass = heatOn && paint ? " is-heat" : "";
        const heatStyle =
          heatOn && paint && paint.color
            ? `--st-heat:${paint.color};border-color:${paint.color};`
            : "";
        const meta =
          st.status === "proposed"
            ? "pending WTL"
            : heatOn && paint && paint.status && paint.status !== "unknown"
              ? paint.status
              : n
                ? `${n} method${n === 1 ? "" : "s"}`
                : "station";
        return `<button type="button" class="area-dir-st${pending}${heatClass}" role="listitem" data-station-id="${escapeHtml(
          st.stationId
        )}" style="left:${st.x}%;top:${st.y}%;${heatStyle}" title="${escapeHtml(
          st.stationLabel
        )}"><span>${escapeHtml(st.stationLabel)}</span><span class="st-meta">${escapeHtml(
          meta
        )}</span></button>`;
      })
      .join("");
    root.querySelectorAll("[data-station-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        enterStationPage(cell, btn.getAttribute("data-station-id"));
      });
    });
    const bar = $("area-dir-station-approve");
    if (bar) {
      const tree = placeTreeForCell(cell);
      const pending = (tree && tree.stations ? tree.stations : []).filter(
        (s) => s && s.status === "proposed"
      );
      if (canApprovePlaceStations(cell) && pending.length) {
        bar.hidden = false;
        bar.innerHTML =
          `<span class="approve-label">Pending stations — WTL approve to populate crop for tech / operators</span>` +
          pending
            .map(
              (s) =>
                `<button type="button" class="btn btn-primary" data-approve="${escapeHtml(
                  s.stationId
                )}">Approve ${escapeHtml(s.stationLabel)}</button><button type="button" class="btn" data-reject="${escapeHtml(
                  s.stationId
                )}">Reject</button>`
            )
            .join("");
        bar.querySelectorAll("[data-approve]").forEach((btn) => {
          btn.addEventListener("click", () =>
            approvePlaceStation(cell, btn.getAttribute("data-approve"))
          );
        });
        bar.querySelectorAll("[data-reject]").forEach((btn) => {
          btn.addEventListener("click", () =>
            rejectPlaceStation(cell, btn.getAttribute("data-reject"))
          );
        });
      } else {
        bar.hidden = true;
        bar.innerHTML = "";
      }
    }
  }

  /**
   * H2: station index stays on the crop (page, not CSS zoom of the plant).
   */
  function enterCropStations(cellArg) {
    const cell = resolveToolCell(cellArg) || cellArg;
    if (!cell) {
      toast("Lock an area first — then open stations");
      return false;
    }
    if (!isSignedIn()) {
      showView("login");
      return false;
    }
    if (!canAccessCell(cell)) {
      toast(`Not assigned to ${cell.name}`);
      return false;
    }
    setExpertiseLock(cell);
    selectedCellId = cell.id;
    mapDepth = "stations";
    showView("area");
    requestAnimationFrame(() => renderAreaDirectory(cell));
    syncPlaceToUrl(cell, { view: "stations" });
    toast(`${cell.name} · stations`);
    return true;
  }

  function enterStationPage(cellArg, stationKey) {
    const cell = resolveToolCell(cellArg) || cellArg;
    if (!cell) return false;
    const st = findDirectoryStation(cell, stationKey);
    if (!st) {
      toast("Station not found");
      return false;
    }
    setExpertiseLock(cell);
    selectedCellId = cell.id;
    focusStationId = st.stationId;
    mapDepth = "station";
    showView("station");
    renderStationPage(cell, st);
    syncPlaceToUrl(cell, { view: "station", station: st.stationLabel });
    return true;
  }

  function renderStationPage(cell, st) {
    const label = $("station-page-label");
    const hint = $("station-page-hint");
    const root = $("station-page-methods");
    if (label) label.textContent = `${cell.name} · ${st.stationLabel}`;
    if (hint) {
      hint.textContent =
        st.status === "proposed"
          ? `${st.stationLabel} is pending WTL — methods stay in TimeTrack until approved`
          : `Methods at ${st.stationLabel} — tap to open TimeTrack`;
    }
    const wtlBar = $("station-page-wtl");
    if (wtlBar) {
      if (canApprovePlaceStations(cell) && st.status === "proposed") {
        wtlBar.hidden = false;
        wtlBar.innerHTML = `<button type="button" class="btn btn-primary" id="btn-station-approve">WTL approve ${escapeHtml(
          st.stationLabel
        )}</button><button type="button" class="btn" id="btn-station-reject">Reject</button>`;
        wtlBar.querySelector("#btn-station-approve")?.addEventListener("click", () =>
          approvePlaceStation(cell, st.stationId)
        );
        wtlBar.querySelector("#btn-station-reject")?.addEventListener("click", () =>
          rejectPlaceStation(cell, st.stationId)
        );
      } else {
        wtlBar.hidden = true;
        wtlBar.innerHTML = "";
      }
    }
    if (!root) return;
    const methods = st.methods || [];
    if (!methods.length) {
      root.innerHTML = `<p class="station-method-empty">No TimeTrack methods on ${escapeHtml(
        st.stationLabel
      )} yet. TMO adds them on the TimeTrack map (H4).</p>`;
      return;
    }
    root.innerHTML = methods
      .map(
        (m) =>
          `<button type="button" class="station-method" role="listitem" data-method-id="${escapeHtml(
            m.methodId || ""
          )}"><span>${escapeHtml(m.methodLabel || m.methodId)}</span><span class="m-src">${escapeHtml(
            m.source || "timetrack"
          )}</span></button>`
      )
      .join("");
    root.querySelectorAll("[data-method-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mid = btn.getAttribute("data-method-id");
        const method = methods.find((x) => x.methodId === mid);
        openTool("timetrack", cell, {
          stationId: st.stationId,
          stationLabel: st.stationLabel,
          methodId: mid,
          methodLabel: method ? method.methodLabel : mid,
          returnView: "station",
        });
      });
    });
  }

  function enterAreaZoomById(cellId) {
    const cell = layout.cells.find((c) => c.id === cellId);
    if (!cell) return;
    enterAreaZoom(cell);
  }

  /**
   * Directory page: a second map filled with the defined cell crop; apps live on it.
   */
  function enterAreaZoom(cell) {
    if (!cell) return;
    if (!isSignedIn()) {
      showView("login");
      toast("Sign in to open a cell");
      return;
    }
    if (!canAccessCell(cell)) {
      toast(
        `Not assigned to ${cell.name} — see Admin for area assignment (your cells: ${(
          session.assignedCellLabels || []
        ).join(", ") || "none"})`
      );
      return;
    }
    ensureCellGeometry(cell);
    setExpertiseLock(cell);
    ensureCellStations(cell);
    selectedCellId = cell.id;
    mapDepth = "zoom";
    clearAreaZoom();
    showView("area");
    requestAnimationFrame(() => {
      renderAreaDirectory(cell);
    });
    syncPlaceToUrl(cell, { view: "area" });
  }

  function exitAreaZoomToPlant() {
    mapDepth = "area";
    clearAreaZoom();
    const cell = resolveToolCell(null);
    showView("map");
    if (cell) syncPlaceToUrl(cell, { view: "map" });
    updateShopMapNote();
  }

  /**
   * Initial font-size guess (viewBox units) so labels start near cell size,
   * then fitLabelToCell() measures getBBox and shrinks to fit.
   */
  function estimateLabelFontSize(name, bounds) {
    const maxW = bounds.width * 0.86;
    const maxH = bounds.height * 0.72;
    const chars = Math.max(1, String(name || "").length);
    // ~0.56em average glyph width for sans-serif
    const byWidth = maxW / (chars * 0.56);
    const byHeight = maxH * 0.9;
    // Cap: never more than ~1/6 of map height; floor: tiny cells still get a speck of text
    return Math.min(8, Math.max(0.9, Math.min(byWidth, byHeight)));
  }

  /** Shrink (or grow slightly) a label until it fits inside the cell bbox with padding. */
  function fitLabelToCell(textEl, polygon) {
    if (!textEl || !polygon || polygon.length < 3) return;
    const bounds = polygonBounds(polygon);
    const maxW = bounds.width * 0.88;
    const maxH = bounds.height * 0.78;
    let fontSize = parseFloat(textEl.getAttribute("font-size")) || estimateLabelFontSize(textEl.textContent, bounds);

    for (let i = 0; i < 14; i++) {
      textEl.setAttribute("font-size", fontSize.toFixed(3));
      // stroke scales with type so halo doesn't overwhelm small labels
      textEl.setAttribute("stroke-width", Math.max(0.15, fontSize * 0.18).toFixed(3));
      let bb;
      try {
        bb = textEl.getBBox();
      } catch {
        break;
      }
      if (!bb || !isFinite(bb.width) || !isFinite(bb.height)) break;

      const overW = bb.width > maxW;
      const overH = bb.height > maxH;
      if (!overW && !overH) {
        // Optional tiny grow if much smaller than cell (readability on large zones)
        if (bb.width < maxW * 0.55 && bb.height < maxH * 0.55 && fontSize < maxH * 0.85) {
          fontSize = Math.min(fontSize * 1.12, maxH * 0.85, 8);
          continue;
        }
        break;
      }
      const scaleW = maxW / Math.max(bb.width, 0.001);
      const scaleH = maxH / Math.max(bb.height, 0.001);
      fontSize *= Math.min(scaleW, scaleH) * 0.96;
      if (fontSize < 0.7) {
        fontSize = 0.7;
        textEl.setAttribute("font-size", fontSize.toFixed(3));
        textEl.setAttribute("stroke-width", "0.12");
        break;
      }
    }
  }

  // ── render map ───────────────────────────────────────────
  function floorSrc() {
    return layout.floorPlan?.src || DEFAULT_FLOOR;
  }

  function syncFloorAspect() {
    const img = $("floor-img");
    const frame = $("map-frame");
    if (!img || !frame) return;
    const w = img.naturalWidth || 1;
    const h = img.naturalHeight || 1;
    frame.style.setProperty("--floor-ar", String(w / h));
  }

  function renderFloorImage() {
    const img = $("floor-img");
    if (!img) return;
    img.src = floorSrc();
    img.alt = `${layout.plantName || "Plant"} floor layout`;
    if (img.complete && img.naturalWidth) syncFloorAspect();
    else img.addEventListener("load", syncFloorAspect, { once: true });
    updateWorkspaceChrome();
    // O6: centralized note — must not clobber place-lock / filter copy
    updateShopMapNote();
    const seedBanner = $("seed-banner");
    if (seedBanner) {
      const empty = !layout.cells.length;
      const title = $("seed-banner-title");
      const text = $("seed-banner-text");
      const btn = $("btn-seed-asm05");
      if (isRealTest()) {
        seedBanner.hidden = !empty;
        if (title) title.textContent = "Real Test empty:";
        if (text)
          text.textContent =
            "Define cells for real plant trials, or switch to a Demo workspace.";
        if (btn) {
          btn.textContent = "Open Data settings";
          btn.dataset.action = "open-data";
        }
      } else {
        // O6: only when map is empty (golden path seeds ASM05+ASM55)
        seedBanner.hidden = !empty;
        if (title) title.textContent = "Demo map empty:";
        if (text)
          text.textContent =
            "Load golden path (ASM05 + ASM55) or define cells — needed for tablet demo.";
        if (btn) {
          btn.textContent = "Load golden path";
          btn.dataset.action = "seed-golden";
        }
      }
    }
  }

  function renderCells() {
    const svg = $("cell-layer");
    if (!svg) return;
    // viewBox 0 0 100 100 so polygon points are percent-based
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");

    const layerEntry = getMapLayerEntry(activeMapLayerId);
    const heatOn = layerEntry && layerEntry.paintMode === "heat";
    // O3: always refresh paint feed before draw (fixture/mock/derived)
    const feed = refreshActiveMapLayerFeed();
    // O5: role expertise map scope (dim/hide unassigned; admin = full plant)
    const roleScopeOn = usesRoleMapScope() && !defineActive;
    const scopeMode = getMapScopeMode();

    const parts = [];
    for (const cell of layout.cells) {
      if (!cell.polygon || cell.polygon.length < 3) continue;
      // Hide solid fill while re-drawing this cell (draft canvas shows outline)
      if (editingCellId && cell.id === editingCellId) continue;
      const allowed = canAccessCell(cell);
      // O5: out-of-scope = signed-in with assignments, cell not assigned
      const roleOut = roleScopeOn && !allowed;
      // Hide mode: skip paint for out-of-scope (layout context gone for those cells)
      if (roleOut && scopeMode === "hide") continue;

      const pts = cell.polygon.map(pctToSvg).join(" ");
      const c = centroid(cell.polygon);
      const bounds = polygonBounds(cell.polygon);
      const fontSize = estimateLabelFontSize(cell.name, bounds);
      const pickable =
        defineActive && (pickCellToEdit || (!editingCellId && layout.cells.length));
      // locked = not assigned (tap gated); same as roleOut when role scope applies
      const locked = isSignedIn() && !allowed && !defineActive;
      const expertise = isExpertiseCell(cell) && !locked;
      const paint = paintForCell(cell, layerEntry, feed);
      const baseColor = heatOn && !locked ? paint.color : cell.color || "#3dba7a";
      // O5: stronger dim for out-of-scope; assigned keep full heat intensity
      const fillA = pickable
        ? 0.18
        : locked
          ? 0.04
          : heatOn
            ? paint.intensity != null
              ? paint.intensity
              : 0.38
            : 0.28;
      const lockClass = locked ? " cell-locked" : "";
      const scopeAttr = roleOut
        ? ' data-role-scope="out"'
        : roleScopeOn && allowed
          ? ' data-role-scope="in"'
          : "";
      const scopeClass = roleOut ? " cell-role-out" : "";
      const expertiseClass = expertise ? " cell-expertise" : "";
      const labelLock = locked ? " cell-label-locked" : "";
      const labelExpertise = expertise ? " cell-label-expertise" : "";
      const heatClass = heatOn && !locked ? " cell-heat" : "";
      const ariaExtra = locked
        ? " (not assigned)"
        : expertise
          ? " (your area)"
          : heatOn && paint.status
            ? ` · ${paint.status}`
            : "";
      const strokeW = expertise ? "0.55" : locked ? "0.22" : "0.35";
      const draftDash =
        outlineStatusOf(cell) === "draft" ? ";stroke-dasharray:1.2 0.8" : "";
      const draftBit =
        outlineStatusOf(cell) === "draft" ? " · draft" : "";
      parts.push(
        `<polygon class="cell${pickable ? " cell-pick-edit" : ""}${lockClass}${scopeClass}${expertiseClass}${heatClass}" data-id="${escapeHtml(
          cell.id
        )}" data-locked="${locked ? "1" : "0"}"${scopeAttr} data-layer-status="${escapeHtml(
          paint.status || ""
        )}" points="${pts}" style="fill:${escapeHtml(
          hexToRgba(baseColor, fillA)
        )};stroke:${escapeHtml(
          expertise ? "#f0c14a" : baseColor
        )};stroke-width:${strokeW}${draftDash}" tabindex="${
          locked ? "-1" : "0"
        }" role="button" aria-label="${escapeHtml(
          cell.name
        )}${escapeHtml(ariaExtra)}${escapeHtml(draftBit)}"></polygon>`
      );
      parts.push(
        `<text class="cell-label${labelLock}${labelExpertise}" data-id="${escapeHtml(cell.id)}" x="${c.x.toFixed(2)}" y="${c.y.toFixed(
          2
        )}" text-anchor="middle" dominant-baseline="middle" font-size="${fontSize.toFixed(
          3
        )}">${escapeHtml(cell.name)}${expertise ? " · here" : locked ? " · locked" : ""}</text>`
      );
    }
    svg.innerHTML = parts.join("");

    // Measure real glyph boxes and resize each label into its cell
    svg.querySelectorAll("text.cell-label").forEach((textEl) => {
      const id = textEl.getAttribute("data-id");
      const cell = layout.cells.find((c) => c.id === id);
      if (cell && !(editingCellId && cell.id === editingCellId)) {
        fitLabelToCell(textEl, cell.polygon);
      }
    });

    const bindCellOpen = (el) => {
      const id = el.getAttribute("data-id");
      const openOrEdit = () => {
        // Only steal the tap for outline edit when the user asked to pick a cell.
        // Define-draw mode must not block directory zoom (ASM05/ASM55 tap).
        if (defineActive && pickCellToEdit && !editingCellId) {
          const target = layout.cells.find((c) => c.id === id);
          if (!canDraftOutline(target)) {
            toast(
              sessionRoleId() === "tech"
                ? "Tech may edit after WTL approval"
                : "Not assigned — cannot draft this cell"
            );
            return;
          }
          beginEditCellOutline(id);
          return;
        }
        if (defineActive && editingCellId) return;
        enterAreaZoomById(id);
      };
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        openOrEdit();
      });
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openOrEdit();
        }
      });
    };
    svg.querySelectorAll("polygon.cell").forEach(bindCellOpen);
    svg.querySelectorAll("text.cell-label").forEach(bindCellOpen);
  }

  function hexToRgba(hex, a) {
    const h = String(hex).replace("#", "");
    if (h.length !== 6) return `rgba(61,186,122,${a})`;
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${a})`;
  }

  function clearDraftCanvas() {
    const canvas = $("draw-layer");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function sizeCanvas() {
    const frame = $("map-frame");
    const canvas = $("draw-layer");
    if (!frame || !canvas) return;
    const rect = frame.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    drawDraft();
  }

  function pctToCanvas(p) {
    const canvas = $("draw-layer");
    return {
      x: (p.x / 100) * canvas.width,
      y: (p.y / 100) * canvas.height,
    };
  }

  function drawDraft() {
    const canvas = $("draw-layer");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (draftPoints.length === 0) return;

    const stroke = defineMode === "trace" ? "#f0b429" : "#4dabf7";
    ctx.lineWidth = Math.max(2, canvas.width * 0.003);
    ctx.strokeStyle = stroke;
    ctx.fillStyle = stroke;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    ctx.beginPath();
    const first = pctToCanvas(draftPoints[0]);
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < draftPoints.length; i++) {
      const p = pctToCanvas(draftPoints[i]);
      ctx.lineTo(p.x, p.y);
    }
    if (defineMode === "dots" && draftPoints.length >= 3) {
      ctx.closePath();
      ctx.fillStyle = "rgba(77, 171, 247, 0.18)";
      ctx.fill();
    }
    ctx.stroke();

    // vertices for dots mode (larger handles while editing — drag targets)
    if (defineMode === "dots") {
      const editing = !!editingCellId;
      draftPoints.forEach((pt, i) => {
        const c = pctToCanvas(pt);
        const isFirst = i === 0;
        const canClose =
          draftPoints.length >= 3 && isFirst && !editing && !vertexDrag.active;
        const isDrag =
          vertexDrag.active && vertexDrag.index === i;
        const isPending =
          vertexDrag.pending && vertexDrag.index === i && !vertexDrag.active;
        const baseR = Math.max(
          editing || isDrag ? 8 : 5,
          canvas.width * (isDrag ? 0.018 : editing ? 0.014 : canClose ? 0.014 : 0.008)
        );
        if (canClose) {
          // ring = short-tap first point to approve/close (new cells only)
          ctx.beginPath();
          ctx.arc(c.x, c.y, baseR + 6, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(61, 186, 122, 0.9)";
          ctx.lineWidth = Math.max(2, canvas.width * 0.003);
          ctx.stroke();
        }
        if (isDrag || isPending) {
          ctx.beginPath();
          ctx.arc(c.x, c.y, baseR + 10, 0, Math.PI * 2);
          ctx.strokeStyle = isDrag
            ? "rgba(240, 180, 41, 0.95)"
            : "rgba(240, 180, 41, 0.55)";
          ctx.lineWidth = Math.max(2, canvas.width * 0.0035);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(c.x, c.y, baseR, 0, Math.PI * 2);
        ctx.fillStyle = isDrag
          ? "#f0b429"
          : canClose
            ? "#3dba7a"
            : editing
              ? "#e8f2ec"
              : "#fff";
        ctx.fill();
        ctx.strokeStyle = isDrag ? "#f0b429" : stroke;
        ctx.lineWidth = Math.max(2, canvas.width * 0.0025);
        ctx.stroke();
      });
    }
    renderVertexHandles();
  }

  function bindVertexHandle(btn) {
    btn.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch" && e.isPrimary === false) return;
      e.preventDefault();
      e.stopPropagation();
      const i = Number(btn.getAttribute("data-vertex"));
      selectedVertexIndex = i;
      beginVertexDrag(i, e);
      updateVertexNudge();
    });
    btn.addEventListener("pointermove", (e) => {
      if (vertexDrag.active) moveVertexDrag(e);
    });
    btn.addEventListener("pointerup", (e) => endVertexDrag(e));
    btn.addEventListener("pointercancel", (e) => endVertexDrag(e));
  }

  function renderVertexHandles() {
    const root = $("vertex-handles");
    if (!root) return;
    const show =
      defineActive &&
      defineMode === "dots" &&
      draftPoints.length > 0 &&
      !drawing;
    root.hidden = !show;
    if (!show) {
      root.innerHTML = "";
      updateVertexNudge();
      return;
    }
    const existing = root.querySelectorAll("[data-vertex]");
    const reuse =
      existing.length === draftPoints.length &&
      (vertexDrag.active || existing.length > 0);
    if (reuse && existing.length === draftPoints.length) {
      existing.forEach((btn) => {
        const i = Number(btn.getAttribute("data-vertex"));
        const pt = draftPoints[i];
        if (!pt) return;
        btn.style.left = `${pt.x}%`;
        btn.style.top = `${pt.y}%`;
        btn.classList.toggle(
          "is-active",
          i === selectedVertexIndex ||
            (vertexDrag.active && vertexDrag.index === i)
        );
      });
      updateVertexNudge();
      return;
    }
    root.innerHTML = draftPoints
      .map((pt, i) => {
        const on =
          i === selectedVertexIndex ||
          (vertexDrag.active && vertexDrag.index === i)
            ? " is-active"
            : "";
        return `<button type="button" class="vertex-handle${on}" data-vertex="${i}" style="left:${pt.x}%;top:${pt.y}%" aria-label="Corner ${i + 1}"></button>`;
      })
      .join("");
    root.querySelectorAll("[data-vertex]").forEach(bindVertexHandle);
    updateVertexNudge();
  }

  function updateVertexNudge() {
    const pad = $("vertex-nudge");
    if (!pad) return;
    const show =
      defineActive &&
      defineMode === "dots" &&
      selectedVertexIndex >= 0 &&
      selectedVertexIndex < draftPoints.length;
    pad.hidden = !show;
    const lab = $("vertex-nudge-label");
    if (lab) {
      lab.textContent = show
        ? `Corner ${selectedVertexIndex + 1} / ${draftPoints.length}`
        : "Corner";
    }
    const del = $("btn-delete-vertex");
    if (del) del.hidden = !show || draftPoints.length <= 3;
  }

  function nudgeSelectedVertex(dx, dy) {
    const i = selectedVertexIndex;
    if (i < 0 || i >= draftPoints.length) return;
    const p = draftPoints[i];
    draftPoints[i] = {
      x: +Math.min(100, Math.max(0, p.x + dx)).toFixed(3),
      y: +Math.min(100, Math.max(0, p.y + dy)).toFixed(3),
    };
    drawDraft();
    updateDraftButtons();
  }

  function deleteSelectedVertex() {
    const i = selectedVertexIndex;
    if (i < 0 || draftPoints.length <= 3) return;
    draftPoints.splice(i, 1);
    selectedVertexIndex = Math.min(i, draftPoints.length - 1);
    drawDraft();
    updateDraftButtons();
  }

  function convertDraftToDots() {
    if (!draftPoints.length) return;
    defineMode = "dots";
    if (draftPoints.length > 24) {
      draftPoints = simplifyRdp(draftPoints, 1.4);
    }
    if (draftPoints.length < 3) return;
    selectedVertexIndex = 0;
    drawing = false;
    $("mode-trace")?.setAttribute("aria-pressed", "false");
    $("mode-dots")?.setAttribute("aria-pressed", "true");
    drawDraft();
    updateDefineHint();
    updateDraftButtons();
    toast("Corners unlocked — drag a handle or use arrows");
  }

  function clearVertexDragTimer() {
    if (vertexDrag.timer != null) {
      clearTimeout(vertexDrag.timer);
      vertexDrag.timer = null;
    }
  }

  function resetVertexDrag() {
    clearVertexDragTimer();
    const canvas = $("draw-layer");
    if (canvas && vertexDrag.pointerId != null) {
      try {
        canvas.releasePointerCapture(vertexDrag.pointerId);
      } catch (_) {}
    }
    vertexDrag.index = -1;
    vertexDrag.pending = false;
    vertexDrag.active = false;
    vertexDrag.pointerId = null;
    vertexDrag.moved = false;
    if (canvas && !drawing) {
      canvas.style.touchAction = "";
      canvas.style.cursor = "";
    }
  }

  /** Finger-friendly hit radius in percent of map frame. */
  function vertexHitRadiusPct() {
    const frame = $("map-frame");
    if (!frame) return 3.5;
    const rect = frame.getBoundingClientRect();
    const px = 44; // finger-sized handle
    const minSide = Math.max(1, Math.min(rect.width, rect.height));
    return Math.max(2.8, Math.min(6, (px / minSide) * 100));
  }

  /** Nearest draft vertex index, or -1. */
  function findVertexAtPct(pt) {
    if (!draftPoints.length || defineMode !== "dots") return -1;
    const r = vertexHitRadiusPct();
    let best = -1;
    let bestD = r;
    for (let i = 0; i < draftPoints.length; i++) {
      const d = dist(pt, draftPoints[i]);
      if (d <= bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  function beginVertexDrag(index, e) {
    if (index < 0 || index >= draftPoints.length) return;
    clearVertexDragTimer();
    vertexDrag.pending = false;
    vertexDrag.active = true;
    vertexDrag.index = index;
    vertexDrag.pointerId = e.pointerId;
    const canvas = $("draw-layer");
    if (canvas) {
      canvas.style.touchAction = "none";
      canvas.style.cursor = "grabbing";
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (_) {}
    drawDraft();
  }

  function moveVertexDrag(e) {
    if (!vertexDrag.active || vertexDrag.index < 0) return;
    if (vertexDrag.pointerId != null && e.pointerId !== vertexDrag.pointerId)
      return;
    e.preventDefault();
    const pt = clientToPct(e.clientX, e.clientY);
    draftPoints[vertexDrag.index] = {
      x: +pt.x.toFixed(3),
      y: +pt.y.toFixed(3),
    };
    vertexDrag.moved = true;
    drawDraft();
  }

  function endVertexDrag(e) {
    if (!vertexDrag.pending && !vertexDrag.active) return false;
    const wasActive = vertexDrag.active;
    const wasPending = vertexDrag.pending;
    const idx = vertexDrag.index;
    const didMove = vertexDrag.moved;
    const pointerId = vertexDrag.pointerId;
    clearVertexDragTimer();

    if (e && pointerId != null) {
      try {
        e.currentTarget.releasePointerCapture(pointerId);
      } catch (_) {}
    }

    vertexDrag.pending = false;
    vertexDrag.active = false;
    vertexDrag.pointerId = null;
    vertexDrag.index = -1;
    vertexDrag.moved = false;
    if (idx >= 0 && idx < draftPoints.length) selectedVertexIndex = idx;

    const canvas = $("draw-layer");
    if (canvas) {
      canvas.style.touchAction = "";
      canvas.style.cursor = "";
    }
    drawDraft();
    updateDraftButtons();

    // Short-tap first vertex without dragging (new cell only) = close/approve
    // (mouse grabs immediately so wasActive; touch may only be pending)
    if (
      !didMove &&
      idx === 0 &&
      draftPoints.length >= 3 &&
      !editingCellId &&
      (wasPending || wasActive)
    ) {
      solidifyDraft();
      return true;
    }
    return wasActive || wasPending;
  }

  // ── define interactions ──────────────────────────────────
  function pinDefineDock() {
    const dock = $("define-dock");
    const spacer = $("define-dock-spacer");
    const header = document.querySelector(".app-header");
    if (!dock || !spacer) return;

    if (!defineActive) {
      dock.hidden = true;
      dock.classList.remove("is-open", "is-pinned");
      spacer.hidden = true;
      spacer.style.height = "0px";
      dock.style.top = "";
      return;
    }

    dock.hidden = false;
    dock.classList.add("is-open", "is-pinned");

    const headerBottom = header ? header.getBoundingClientRect().bottom : 0;
    dock.style.top = `${Math.max(0, headerBottom)}px`;

    // Match spacer to dock height so map content isn't hidden under fixed bar
    const h = dock.offsetHeight;
    spacer.hidden = false;
    spacer.style.height = `${h}px`;
  }

  function getEditingCell() {
    if (!editingCellId) return null;
    return layout.cells.find((c) => c.id === editingCellId) || null;
  }

  function updateDefineChrome() {
    const title = $("define-title");
    const editing = getEditingCell();
    if (title) {
      if (editing) {
        title.textContent = `Edit · ${editing.name}`;
      } else if (pickCellToEdit) {
        title.textContent = "Pick cell to edit";
      } else {
        title.textContent = "Define cells";
      }
    }
  }

  /**
   * Re-draw an existing cell outline. Keeps id, name, stations, staffing.
   */
  function beginEditCellOutline(cellId) {
    const cell = layout.cells.find((c) => c.id === cellId);
    if (!cell) {
      toast("Cell not found");
      return;
    }
    if (!cell.polygon || cell.polygon.length < 3) {
      toast("Cell has no outline to edit");
      return;
    }
    pickCellToEdit = false;
    editingCellId = cell.id;
    // Enter define UI without wiping the draft we load next
    defineActive = true;
    defineMode = "dots";
    drawing = false;
    draftPoints = cell.polygon.map((p) => ({
      x: +Number(p.x).toFixed(3),
      y: +Number(p.y).toFixed(3),
    }));

    const scroller = $("map-scroller");
    const frame = $("map-frame");
    const bar = $("define-bar");
    const btn = $("btn-define-cells");
    document.body.classList.toggle("define-active", true);
    scroller?.classList.add("define-mode");
    frame?.classList.add("define");
    frame?.classList.remove("browse");
    if (bar) bar.classList.add("visible");
    if (btn) {
      btn.setAttribute("aria-pressed", "true");
      btn.classList.add("active");
    }
    $("mode-trace")?.setAttribute("aria-pressed", "false");
    $("mode-dots")?.setAttribute("aria-pressed", "true");

    showView("map");
    updateDefineChrome();
    updateDefineHint();
    updateDraftButtons();
    renderFloorImage();
    renderCells();
    pinDefineDock();
    requestAnimationFrame(() => {
      pinDefineDock();
      sizeCanvas();
      drawDraft();
      $("map-scroller")?.scrollIntoView({ block: "start" });
    });
    selectedVertexIndex = 0;
    toast(
      `Editing “${cell.name}” — drag a corner handle or use arrows, then Approve`
    );
  }

  function beginPickCellToEdit() {
    if (!layout.cells.length) {
      toast("No cells yet — define one first");
      return;
    }
    editingCellId = null;
    pickCellToEdit = true;
    draftPoints = [];
    drawing = false;
    setDefineActive(true, { keepPick: true });
    toast("Tap a cell on the map to edit its outline");
  }

  function setDefineActive(on, opts) {
    const options = opts || {};
    defineActive = !!on;
    drawing = false;
    resetVertexDrag();
    if (!defineActive) {
      editingCellId = null;
      pickCellToEdit = false;
      draftPoints = [];
      clearDraftCanvas();
    } else if (!options.keepEdit && !options.keepPick) {
      // Fresh "new cell" define session
      if (!options.preserveDraft) {
        editingCellId = null;
        pickCellToEdit = !!options.pickToEdit;
        draftPoints = [];
        clearDraftCanvas();
      }
    } else if (options.keepPick) {
      pickCellToEdit = true;
      editingCellId = null;
      draftPoints = [];
      clearDraftCanvas();
    }

    const scroller = $("map-scroller");
    const frame = $("map-frame");
    const bar = $("define-bar");
    const btn = $("btn-define-cells");

    if (defineActive) {
      mapDepth = "area";
      clearAreaZoom();
      if (navView !== "map") showView("map");
    }
    document.body.classList.toggle("define-active", defineActive);
    scroller.classList.toggle("define-mode", defineActive);
    frame.classList.toggle("define", defineActive);
    frame.classList.toggle("browse", !defineActive);
    if (bar) bar.classList.add("visible");
    btn.setAttribute("aria-pressed", defineActive ? "true" : "false");
    btn.classList.toggle("active", defineActive);

    $("btn-undo-point").disabled = draftPoints.length === 0;
    $("btn-cancel-draft").disabled = draftPoints.length === 0;
    updateDefineChrome();
    updateDraftButtons();

    renderFloorImage();
    renderCells();
    pinDefineDock();
    // second frame after paint so dock height is accurate
    requestAnimationFrame(() => {
      pinDefineDock();
      sizeCanvas();
      if (draftPoints.length) drawDraft();
      $("map-scroller")?.scrollIntoView({ block: "start" });
    });
    updateDefineHint();
  }

  function setDefineMode(mode) {
    defineMode = mode === "dots" ? "dots" : "trace";
    resetVertexDrag();
    // Switching mode while editing: clear draft so user re-draws cleanly
    // (existing shape remains until Save — cancel restores by re-entering edit)
    if (!editingCellId) {
      draftPoints = [];
    } else {
      // Keep loaded outline when staying in dots; clear if switching to trace to re-trace
      if (defineMode === "trace") {
        draftPoints = [];
      }
    }
    drawing = false;
    clearDraftCanvas();
    if (draftPoints.length) drawDraft();
    $("mode-trace").setAttribute("aria-pressed", defineMode === "trace" ? "true" : "false");
    $("mode-dots").setAttribute("aria-pressed", defineMode === "dots" ? "true" : "false");
    updateDefineHint();
    updateDraftButtons();
  }

  function updateDefineHint() {
    const el = $("define-hint");
    if (!el) return;
    const editing = getEditingCell();
    if (pickCellToEdit && !editing) {
      el.textContent = "Tap an existing cell on the map to re-draw its outline.";
      return;
    }
    if (editing) {
      el.textContent =
        defineMode === "trace"
          ? `Re-trace “${editing.name}”, or tap Edit corners to drag dots. Name & stations kept.`
          : `Drag a corner handle (or use arrows). Then Save outline. Name & stations kept.`;
      return;
    }
    el.textContent =
      defineMode === "trace"
        ? "Drag to trace. Then Edit corners to nudge dots, or release to name. Tap a cell to edit it."
        : "Tap to place corners · drag a handle to move · arrows nudge · short-tap first corner to close.";
  }

  function updateDraftButtons() {
    const n = draftPoints.length;
    const approve = $("btn-close-shape");
    const countEl = $("define-count");
    const canApproveDots = defineMode === "dots" && n >= 3;
    const editing = getEditingCell();
    const saveLabel = editing ? "Save outline" : "Approve cell";

    // Approve is the dots finish CTA (trace auto-finishes on release)
    if (defineMode === "dots") {
      approve.hidden = false;
      approve.disabled = !canApproveDots;
      approve.textContent =
        n < 3
          ? `${saveLabel} (${n}/3 corners min)`
          : `${saveLabel} · ${n} corners`;
    } else {
      approve.hidden = true;
      approve.disabled = true;
      approve.textContent = saveLabel;
    }

    $("btn-undo-point").disabled = n === 0;
    $("btn-cancel-draft").disabled = n === 0 && !editing;
    const cornersBtn = $("btn-edit-corners");
    if (cornersBtn) {
      const canRefine = n >= 3 && defineMode === "trace";
      cornersBtn.hidden = !canRefine;
      cornersBtn.disabled = !canRefine;
    }
    const restoreBtn = $("btn-restore-outline");
    if (restoreBtn) {
      restoreBtn.hidden = !editing;
      restoreBtn.disabled = !editing;
    }

    if (countEl) {
      if (defineMode === "dots" && n > 0) {
        countEl.hidden = false;
        countEl.textContent = canApproveDots
          ? editing
            ? `${n} corners — drag a handle or use arrows · Save outline`
            : `${n} corners — drag a handle · short-tap first to close`
          : `${n} corner${n === 1 ? "" : "s"} — need ${3 - n} more, then ${
              editing ? "Save" : "Approve"
            }`;
      } else {
        countEl.hidden = true;
        countEl.textContent = "";
      }
    }
    if (defineActive) requestAnimationFrame(pinDefineDock);
  }

  function findCellAtPct(pt) {
    if (!layout || !layout.cells) return null;
    for (let i = layout.cells.length - 1; i >= 0; i--) {
      const cell = layout.cells[i];
      if (!cell.polygon || cell.polygon.length < 3) continue;
      if (editingCellId && cell.id === editingCellId) continue;
      if (pointInPolygon(pt, cell.polygon)) return cell;
    }
    return null;
  }

  function onPointerDown(e) {
    if (!defineActive) return;
    // Don't steal two-finger pan / scrollbar gestures
    if (e.pointerType === "touch" && e.isPrimary === false) return;

    const pt = clientToPct(e.clientX, e.clientY);

    // Tap an existing cell to edit its outline (before starting a new stroke)
    if (!drawing && !editingCellId && !vertexDrag.active && !vertexDrag.pending) {
      const hit = findCellAtPct(pt);
      if (hit) {
        e.preventDefault();
        beginEditCellOutline(hit.id);
        return;
      }
      if (pickCellToEdit) {
        e.preventDefault();
        toast("Tap inside a cell outline to edit it");
        return;
      }
    }

    if (defineMode === "trace") {
      e.preventDefault();
      drawing = true;
      draftPoints = [pt];
      drawDraft();
      updateDraftButtons();
      // While tracing, block page pan so the stroke doesn't scroll away
      const canvas = $("draw-layer");
      if (canvas) canvas.style.touchAction = "none";
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch (_) {}
      return;
    }

    // ── Dots mode ──────────────────────────────────────────
    // Hold on a corner → drag into place → release (edit + new)
    const vIdx = findVertexAtPct(pt);
    if (vIdx >= 0) {
      e.preventDefault();
      resetVertexDrag();
      vertexDrag.index = vIdx;
      vertexDrag.pointerId = e.pointerId;
      vertexDrag.startClientX = e.clientX;
      vertexDrag.startClientY = e.clientY;
      vertexDrag.moved = false;

      const isTouch = e.pointerType === "touch";
      selectedVertexIndex = vIdx;
      if (!isTouch) {
        // Mouse / pen: press on dot = grab immediately, drag, release
        beginVertexDrag(vIdx, e);
        return;
      }

      // Touch: grab immediately on a vertex hit (handles are 44px). Empty map still pans.
      beginVertexDrag(vIdx, e);
      return;
    }

    // Empty space: place a new corner (not while mid-drag)
    if (vertexDrag.active || vertexDrag.pending) return;
    e.preventDefault();
    draftPoints.push({ x: +pt.x.toFixed(3), y: +pt.y.toFixed(3) });
    drawDraft();
    updateDraftButtons();
  }

  function onPointerMove(e) {
    if (!defineActive) return;

    // Pending hold: cancel if finger slides (map pan) before grab
    if (vertexDrag.pending && !vertexDrag.active) {
      if (vertexDrag.pointerId != null && e.pointerId !== vertexDrag.pointerId)
        return;
      const dx = e.clientX - vertexDrag.startClientX;
      const dy = e.clientY - vertexDrag.startClientY;
      if (Math.hypot(dx, dy) > 12) {
        // Slid before hold completed — abandon grab so scroll can proceed
        resetVertexDrag();
        drawDraft();
      }
      return;
    }

    if (vertexDrag.active) {
      moveVertexDrag(e);
      return;
    }

    if (defineMode !== "trace" || !drawing) return;
    e.preventDefault();
    const pt = clientToPct(e.clientX, e.clientY);
    const last = draftPoints[draftPoints.length - 1];
    // sample to avoid huge arrays
    if (!last || dist(pt, last) >= 0.6) {
      draftPoints.push(pt);
      drawDraft();
    }
  }

  function onPointerUp(e) {
    if (!defineActive) return;

    if (vertexDrag.pending || vertexDrag.active) {
      e.preventDefault();
      endVertexDrag(e);
      return;
    }

    if (defineMode !== "trace" || !drawing) return;
    e.preventDefault();
    drawing = false;
    const canvas = $("draw-layer");
    if (canvas) canvas.style.touchAction = "";
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch (_) {}

    if (draftPoints.length < 8) {
      draftPoints = [];
      clearDraftCanvas();
      updateDraftButtons();
      toast("Trace a larger shape");
      return;
    }

    // simplify then solidify
    let simplified = simplifyRdp(draftPoints, 1.2);
    if (simplified.length < 3) simplified = draftPoints.filter((_, i) => i % 4 === 0);
    if (simplified.length < 3) {
      draftPoints = [];
      clearDraftCanvas();
      updateDraftButtons();
      toast("Could not simplify outline — try again");
      return;
    }
    // close if not closed
    if (dist(simplified[0], simplified[simplified.length - 1]) > 1) {
      // ok — polygon renderer closes
    }
    draftPoints = simplified;
    convertDraftToDots();
    toast("Trace parked as corners — drag handles, then Approve");
  }

  function undoPoint() {
    if (vertexDrag.active || vertexDrag.pending) resetVertexDrag();
    if (!draftPoints.length) return;
    draftPoints.pop();
    drawDraft();
    updateDraftButtons();
  }

  function cancelDraft() {
    const editing = getEditingCell();
    drawing = false;
    resetVertexDrag();
    // Clear draft so user can re-draw; saved outline stays until Save
    draftPoints = [];
    clearDraftCanvas();
    updateDraftButtons();
    if (editing) {
      toast("Draft cleared — re-draw outline, then Save. Exit keeps the previous shape.");
    }
  }

  /** Reload saved outline into the draft while editing. */
  function restoreEditingDraft() {
    const editing = getEditingCell();
    if (!editing || !editing.polygon || editing.polygon.length < 3) return;
    resetVertexDrag();
    draftPoints = editing.polygon.map((p) => ({
      x: +Number(p.x).toFixed(3),
      y: +Number(p.y).toFixed(3),
    }));
    drawing = false;
    drawDraft();
    updateDraftButtons();
    toast("Restored last saved outline into draft");
  }

  function solidifyDraft() {
    if (draftPoints.length < 3) {
      toast("Need at least 3 points");
      return;
    }
    const poly = draftPoints.map((p) => ({ x: +p.x.toFixed(3), y: +p.y.toFixed(3) }));
    const editing = getEditingCell();
    if (editing) {
      if (!canDraftOutline(editing)) {
        toast("Not allowed to edit this cell outline");
        return;
      }
      commitEditedOutline(editing, poly);
      return;
    }
    if (sessionRoleId() === "tech") {
      toast("Tech can only edit approved cells — tap one, don’t draw new");
      return;
    }
    if (!canDraftOutline(null)) {
      toast("Sign in as TMO, WTL, or Admin to define cells");
      return;
    }
    openNamePrompt(poly);
  }

  function stampOutlineAfterEdit(cell) {
    const r = sessionRoleId();
    if (r === "admin" || r === "wtl") {
      cell.outlineStatus = "approved";
      cell.approvedPolygon = JSON.parse(JSON.stringify(cell.polygon));
      cell.approvedBy = session?.userId || r;
      cell.approvedAt = new Date().toISOString();
    } else {
      cell.outlineStatus = "draft";
      cell.proposedBy = session?.userId || r;
    }
  }

  function approveOutlineCell(cell) {
    if (!cell) {
      toast("Pick a cell to approve");
      return;
    }
    if (!canApproveOutline(cell)) {
      toast("WTL (assigned cells) or Admin can approve");
      return;
    }
    cell.outlineStatus = "approved";
    cell.approvedPolygon = JSON.parse(JSON.stringify(cell.polygon || []));
    cell.approvedBy = session?.userId || "wtl";
    cell.approvedAt = new Date().toISOString();
    saveLayout();
    renderCells();
    toast(`WTL approved ${cell.name} — tech tools may use this layout`);
  }

  function commitEditedOutline(cell, polygon) {
    cell.polygon = polygon;
    cell.updatedAt = new Date().toISOString();
    stampOutlineAfterEdit(cell);
    saveLayout();
    const name = cell.name;
    editingCellId = null;
    pickCellToEdit = false;
    draftPoints = [];
    clearDraftCanvas();
    updateDraftButtons();
    updateDefineChrome();
    renderCells();
    renderAdminCellList();
    // Stay in define mode so user can edit another or Exit
    pickCellToEdit = layout.cells.length > 0;
    updateDefineHint();
    updateDefineChrome();
    renderCells();
    toast(
      outlineStatusOf(cell) === "approved"
        ? `Saved + approved “${name}”`
        : `Draft saved for “${name}” — WTL must approve`
    );
  }

  function openNamePrompt(polygon) {
    const overlay = $("name-prompt");
    const input = $("cell-name-input");
    overlay.dataset.pending = JSON.stringify(polygon);
    input.value = "";
    overlay.classList.add("open");
    setTimeout(() => input.focus(), 50);
  }

  function closeNamePrompt() {
    $("name-prompt").classList.remove("open");
    $("name-prompt").dataset.pending = "";
  }

  function commitNamedCell() {
    const overlay = $("name-prompt");
    const name = ($("cell-name-input").value || "").trim();
    if (!name) {
      toast("Enter a cell name");
      return;
    }
    let polygon;
    try {
      polygon = JSON.parse(overlay.dataset.pending || "[]");
    } catch {
      polygon = [];
    }
    if (!Array.isArray(polygon) || polygon.length < 3) {
      closeNamePrompt();
      toast("Invalid outline");
      return;
    }

    const color = CELL_COLORS[layout.cells.length % CELL_COLORS.length];
    const cell = {
      id: uid("cell"),
      name,
      polygon,
      solidified: true,
      color,
      createdAt: new Date().toISOString(),
      outlineStatus: "draft",
    };
    stampOutlineAfterEdit(cell);
    ensureCellStations(cell);
    // Golden path defaults when naming ASM05
    if (name.toUpperCase() === "ASM05") {
      cell.id = cell.id.startsWith("cell-") ? cell.id : "cell-asm05";
      cell.stations[0].name = "Station 1";
      cell.stations[0].demand = 150;
      cell.stations[0].opsNeeded = 2;
      cell.stations[1].name = "Station 2";
      cell.stations[1].demand = 200;
      cell.stations[1].opsNeeded = 3;
    }
    layout.cells.push(cell);
    saveLayout();
    draftPoints = [];
    clearDraftCanvas();
    updateDraftButtons();
    closeNamePrompt();
    renderCells();
    renderAdminCellList();
    toast(
      outlineStatusOf(cell) === "approved"
        ? `Approved “${name}”`
        : `Draft “${name}” — WTL must approve before tech tools`
    );
  }

  // ── views / navigation ───────────────────────────────────
  function showView(name) {
    // Gate plant views behind session (login always allowed)
    if (name !== "login" && !isSignedIn()) {
      name = "login";
    }
    // O1: assigned-cell roles cannot free-roam map without expertise lock
    if (
      name === "map" &&
      isSignedIn() &&
      needsForcedAreaPick()
    ) {
      name = "area-pick";
    }
    if (name === "hub" || name === "staff" || name === "area" || name === "station") {
      if (isSignedIn() && needsForcedAreaPick() && !(expertiseCellId || expertiseCellLabel)) {
        name = "area-pick";
      }
    }
    navView = name;
    document.body.dataset.view = name;
    document.querySelectorAll(".view").forEach((v) => {
      v.classList.toggle("active", v.id === `view-${name}`);
    });
    const back = $("btn-back");
    if (back) {
      const hideBack =
        (name === "map" && mapDepth === "area") ||
        name === "login" ||
        name === "area-pick";
      back.hidden = hideBack;
      if (name === "staff") {
        back.setAttribute("aria-label", "Back to cell hub");
        back.title = "Back to cell hub";
      } else if (name === "station") {
        back.setAttribute("aria-label", "Back to stations");
        back.title = "Stations · expertise stays locked";
      } else if (name === "map" && mapDepth === "stations") {
        back.setAttribute("aria-label", "Back to area map");
        back.title = "Area map · expertise stays locked";
      } else if (name === "area") {
        back.setAttribute("aria-label", "Back to plant map");
        back.title = "Plant map · expertise stays locked";
      } else if (name === "hub" && (expertiseCellId || expertiseCellLabel)) {
        back.setAttribute("aria-label", "Back to map (area locked)");
        back.title = "Back to map · area stays locked";
      } else {
        back.setAttribute("aria-label", "Back to map");
        back.title = "Back to map";
      }
    }
    // Hide define while not on map
    if (name !== "map" && defineActive) setDefineActive(false);

    updateSessionChrome();
    updateAreaLockChrome();

    if (name === "login") {
      renderLoginList();
    }
    if (name === "area-pick") {
      renderAreaPickList();
    }

    if (name === "map") {
      renderMapLayerChrome();
      renderMapAreaTray();
      requestAnimationFrame(() => {
        sizeCanvas();
        renderCells();
        updateAreaLockChrome();
        renderMapLayerChrome();
        renderMapAreaTray();
        if (mapDepth === "stations") renderStationMap();
        clearAreaZoom();
      });
    }
    if (name === "area") {
      renderMapLayerChrome();
      const ac = resolveToolCell(null);
      if (ac) {
        requestAnimationFrame(() => renderAreaDirectory(ac));
      }
    }
    if (name === "station") {
      renderMapLayerChrome();
    }
    if (name === "hub") {
      renderMapAreaTray(); // hide map tray while on hub
    }
    if (name !== "map") {
      // Ensure map tray hidden on non-map views
      const tray = $("map-area-tray");
      if (tray && name !== "map") tray.hidden = true;
      const stLayer = $("station-map-layer");
      if (stLayer && name !== "map") stLayer.hidden = true;
      const frame = $("map-frame");
      if (frame && name !== "map") frame.classList.remove("station-depth");
    }
  }

  function navigateBack() {
    if (navView === "staff") {
      openCell(selectedCellId);
      return;
    }
    if (navView === "station") {
      const cell = resolveToolCell(null);
      if (cell) {
        enterCropStations(cell);
        toast("Stations · lock kept");
      } else {
        showView("map");
      }
      return;
    }
    if (navView === "area" && mapDepth === "stations") {
      const cell = resolveToolCell(null);
      if (cell) {
        mapDepth = "zoom";
        showView("area");
        requestAnimationFrame(() => renderAreaDirectory(cell));
        syncPlaceToUrl(cell, { view: "area" });
        toast("Area directory · lock kept");
      }
      return;
    }
    // M2: from station map → zoomed area directory (keep expertise)
    if (navView === "map" && mapDepth === "stations") {
      exitStationMap();
      toast("Area directory · lock kept");
      return;
    }
    if (navView === "area" || (navView === "map" && mapDepth === "zoom")) {
      exitAreaZoomToPlant();
      toast("Plant map · lock kept");
      return;
    }
    // Leave hub → map; expertise lock stays (O1 place lock)
    // O4: keep selectedCellId when place locked so tray/openTool still resolve cell
    if (!(expertiseCellId || expertiseCellLabel)) {
      selectedCellId = null;
    }
    if (needsForcedAreaPick()) {
      showView("area-pick");
      return;
    }
    showView("map");
    const placeCell = resolveToolCell(null);
    if (placeCell) syncPlaceToUrl(placeCell, { view: null });
  }

  function openChangeAreaPicker() {
    // Keep last area in storage; clear active lock so pick is required again
    // O2: do NOT clear activeMapLayerId — filter is independent of place lock
    expertiseCellId = null;
    expertiseCellLabel = null;
    selectedCellId = null;
    mapDepth = "area";
    clearAreaZoom();
    focusStationId = null;
    const stLayer = $("station-map-layer");
    if (stLayer) {
      stLayer.hidden = true;
      stLayer.innerHTML = "";
    }
    $("map-frame")?.classList.remove("station-depth");
    updateAreaLockChrome();
    const tray = $("map-area-tray");
    if (tray) {
      tray.hidden = true;
    }
    showView("area-pick");
  }

  // ── O2 map layer switcher + O3 paint adapters ────────────
  function getMapLayerEntry(layerId) {
    return (
      MAP_LAYER_REGISTRY.layers.find((L) => L.id === layerId) ||
      MAP_LAYER_REGISTRY.layers.find(
        (L) => L.id === MAP_LAYER_REGISTRY.defaultLayerId
      )
    );
  }

  function enabledMapLayers() {
    return MAP_LAYER_REGISTRY.layers
      .filter((L) => L.enabled)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  function loadActiveMapLayer() {
    try {
      const raw = sessionStorage.getItem(MAP_LAYER_KEY);
      if (raw && getMapLayerEntry(raw) && getMapLayerEntry(raw).enabled) {
        activeMapLayerId = raw;
        return activeMapLayerId;
      }
    } catch (_) {}
    activeMapLayerId = MAP_LAYER_REGISTRY.defaultLayerId;
    return activeMapLayerId;
  }

  function saveActiveMapLayer(layerId) {
    activeMapLayerId = layerId || MAP_LAYER_REGISTRY.defaultLayerId;
    try {
      sessionStorage.setItem(MAP_LAYER_KEY, activeMapLayerId);
    } catch (_) {}
  }

  /** M1: brief map edge flash so filter switch is unmistakable */
  function flashMapFilterChange() {
    document.querySelectorAll(".map-filter-flash").forEach((el) => {
      el.classList.remove("is-on");
      void el.offsetWidth;
      el.classList.add("is-on");
      window.setTimeout(() => {
        el.classList.remove("is-on");
      }, 400);
    });
  }

  /**
   * Switch map filter. Never clears expertise / session / selected hub cell / station depth.
   * @param {string} layerId
   */
  function setMapLayer(layerId) {
    const entry = getMapLayerEntry(layerId);
    if (!entry || !entry.enabled) {
      toast("Layer not available");
      return;
    }
    if (activeMapLayerId === entry.id) {
      refreshActiveMapLayerFeed();
      renderMapLayerChrome();
      if (navView === "map" && mapDepth === "stations") renderStationMap();
      if (navView === "area") {
        const same = resolveToolCell(null);
        if (same) renderAreaDirectory(same);
      }
      return;
    }
    // Capture place lock so we can assert it survives (O2 law)
    const lockBefore = {
      id: expertiseCellId,
      label: expertiseCellLabel,
      selected: selectedCellId,
      depth: mapDepth,
      station: focusStationId,
    };
    saveActiveMapLayer(entry.id);
    refreshActiveMapLayerFeed();
    renderMapLayerChrome({ pulse: true });
    flashMapFilterChange();
    if (navView === "map") {
      renderCells();
      if (mapDepth === "stations") renderStationMap();
    }
    if (navView === "area") {
      const ac = resolveToolCell(null);
      if (ac) renderAreaDirectory(ac);
    }
    // O6: map footer reflects active filter name under place lock
    updateShopMapNote();
    // O4: optional layer in URL without clearing place lock
    const placeCell = resolveToolCell(null);
    const urlView =
      navView === "hub"
        ? "hub"
        : navView === "station"
          ? "station"
          : navView === "area" && mapDepth === "stations"
            ? "stations"
            : navView === "area"
              ? "area"
              : navView === "map" && mapDepth === "stations"
                ? "stations"
                : null;
    if (placeCell) syncPlaceToUrl(placeCell, { view: urlView });
    else if (expertiseCellLabel) {
      try {
        const u = new URL(window.location.href);
        if (entry.id !== MAP_LAYER_REGISTRY.defaultLayerId) {
          u.searchParams.set("layer", entry.id);
        } else {
          u.searchParams.delete("layer");
        }
        if (urlView) u.searchParams.set("view", urlView);
        history.replaceState(null, "", u.toString());
      } catch (_) {}
    }
    // Place lock + depth must be unchanged
    if (
      lockBefore.id !== expertiseCellId ||
      lockBefore.label !== expertiseCellLabel ||
      lockBefore.selected !== selectedCellId ||
      lockBefore.depth !== mapDepth ||
      lockBefore.station !== focusStationId
    ) {
      console.warn("[OpsHub] map layer switch must not clear place lock or station depth");
    }
    // Pill + chip pulse + edge flash already confirm the switch.
    // Do not toast over the filter chips (covers the next pill on phones).
  }

  function isStationMapDepth() {
    return mapDepth === "stations";
  }

  /**
   * M2: enter station map for locked area. Does not clear place lock.
   */
  function enterStationMap(opts) {
    const options = opts || {};
    if (!isSignedIn()) {
      showView("login");
      toast("Sign in first");
      return false;
    }
    if (defineActive) {
      toast("Exit define mode first");
      return false;
    }
    let cell = resolveToolCell(null);
    if (!cell && (expertiseCellId || expertiseCellLabel)) {
      cell = findCellForExpertiseLabel(expertiseCellLabel, expertiseCellId);
    }
    if (!cell) {
      toast("Lock an area first — then open stations");
      return false;
    }
    if (!canAccessCell(cell)) {
      toast(`Not assigned to ${cell.name}`);
      return false;
    }
    if (!options.keepStationFocus) focusStationId = null;
    return enterCropStations(cell);
  }

  /**
   * M2: back to area map without clearing expertise.
   */
  function exitStationMap() {
    focusStationId = null;
    const cell = resolveToolCell(null);
    const frame = $("map-frame");
    if (frame) frame.classList.remove("station-depth");
    const layer = $("station-map-layer");
    if (layer) {
      layer.hidden = true;
      layer.innerHTML = "";
    }
    if (cell && cell.polygon && cell.polygon.length >= 3) {
      enterAreaZoom(cell);
    } else {
      mapDepth = "area";
      clearAreaZoom();
      showView("map");
      if (cell) syncPlaceToUrl(cell, { view: "map" });
    }
    updateShopMapNote();
  }

  function updateStationMapChrome() {
    const layer = $("station-map-layer");
    const frame = $("map-frame");
    if (!layer || !frame) return;
    const show =
      navView === "map" &&
      isSignedIn() &&
      mapDepth === "stations" &&
      !defineActive &&
      !!(expertiseCellId || expertiseCellLabel);
    frame.classList.toggle("station-depth", !!show);
    if (!show) {
      layer.hidden = true;
      if (mapDepth !== "stations") layer.innerHTML = "";
      return;
    }
    renderStationMap();
  }

  /**
   * Paint station nodes for locked cell (primary filter surface).
   */
  function renderStationMap() {
    const root = $("station-map-layer");
    if (!root) return;
    const show =
      navView === "map" &&
      mapDepth === "stations" &&
      isSignedIn() &&
      !defineActive;
    if (!show) {
      root.hidden = true;
      return;
    }
    const cell = resolveToolCell(null);
    if (!cell) {
      root.hidden = false;
      root.innerHTML =
        '<div class="station-map-head"><p class="station-map-title">No area cell</p><p class="station-map-sub">Load golden path or lock a cell on the map.</p></div>';
      return;
    }
    ensureCellStations(cell);
    const stations = cell.stations || [];
    const layerEntry = getMapLayerEntry(activeMapLayerId);
    const feed = refreshActiveMapLayerFeed();
    const heatOn = layerEntry && layerEntry.paintMode === "heat";

    root.hidden = false;
    const layerName = (layerEntry && (layerEntry.shortLabel || layerEntry.label)) || "Layout";
    root.innerHTML = `<div class="station-map-head">
      <p class="station-map-title">${escapeHtml(cell.name)} · stations</p>
      <p class="station-map-sub">Filter · ${escapeHtml(layerName)} · tap station for tools + PlantContext</p>
    </div>
    <div class="station-map-grid" role="list">
      ${stations
        .map((st) => {
          const paint = paintForStation(cell, st, layerEntry, feed);
          const color = heatOn ? paint.color : cell.color || "#3dba7a";
          const focus = focusStationId === st.id ? " is-focus" : "";
          const statusLabel = heatOn
            ? paint.status || "unknown"
            : "layout";
          const meta =
            paint.label && paint.label !== st.name
              ? paint.label
              : `${st.opsPlaced || 0}/${st.opsNeeded || 0} ops`;
          return `<button type="button" class="station-map-node${focus}" role="listitem" data-station-id="${escapeHtml(
            st.id
          )}" style="border-color:${escapeHtml(color)};box-shadow:inset 0 0 0 2px ${escapeHtml(
            hexToRgba(color, heatOn ? 0.35 : 0.12)
          )}" aria-label="${escapeHtml(st.name)} · ${escapeHtml(statusLabel)}">
            <span class="station-map-node-name">${escapeHtml(st.name)}</span>
            <span class="station-map-node-status" style="color:${escapeHtml(
              color
            )}">${escapeHtml(statusLabel)}</span>
            <span class="station-map-node-meta">${escapeHtml(meta)}</span>
          </button>`;
        })
        .join("")}
    </div>`;

    root.querySelectorAll("[data-station-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.getAttribute("data-station-id");
        onStationMapTap(cell, sid);
      });
    });
  }

  /**
   * Tap station on station map → focus + open default layer tool or hub with station context.
   */
  function onStationMapTap(cell, stationId) {
    if (!cell || !stationId) return;
    ensureCellStations(cell);
    const st = (cell.stations || []).find((s) => s.id === stationId);
    if (!st) return;
    focusStationId = st.id;
    const layerEntry = getMapLayerEntry(activeMapLayerId);
    const appId =
      (layerEntry && layerEntry.defaultOpenAppId) || null;
    // Keep URL depth for OpsHome return
    syncPlaceToUrl(cell, { view: "stations" });
    if (appId && appId !== "layout") {
      openTool(appId, cell, {
        stationId: st.id,
        stationLabel: st.name,
        returnView: "stations",
      });
      return;
    }
    // Layout filter or no default app: open hub with station focus note
    openCell(cell.id, { stationId: st.id, stationLabel: st.name });
    toast(`${st.name} · ${cell.name}`);
  }

  function paintForStation(cell, station, layerEntry, feed) {
    if (!station) {
      return { color: "#868e96", status: "unknown", label: "", intensity: 0.2 };
    }
    if (!layerEntry || layerEntry.paintMode === "neutral" || layerEntry.id === "layout") {
      return {
        color: (cell && cell.color) || "#3dba7a",
        status: "neutral",
        label: station.name,
        intensity: 0.28,
      };
    }
    const node = findPaintNodeForStation(cell, station, feed || activeMapLayerFeed);
    if (node) {
      const status = node.status || "unknown";
      return {
        color: statusColor(layerEntry, status),
        status,
        label: node.label || station.name,
        intensity: node.intensity != null ? Number(node.intensity) : 0.4,
        openAppId: node.openAppId || layerEntry.defaultOpenAppId || null,
      };
    }
    return {
      color: statusColor(layerEntry, "unknown"),
      status: "unknown",
      label: station.name,
      intensity: 0.2,
    };
  }

  function findPaintNodeForStation(cell, station, feed) {
    if (!cell || !station || !feed || !Array.isArray(feed.nodes)) return null;
    const nameKey = normalizeCellKey(cell.name);
    const idKey = normalizeCellKey(cell.id);
    const stId = String(station.id || "");
    const stKey = normalizeStationKey(station.name);
    let hit = feed.nodes.find((n) => {
      if (!n.stationId && !n.stationLabel) return false;
      const ck = normalizeCellKey(n.cellLabel || n.cellId);
      if (ck && ck !== nameKey && ck !== idKey) return false;
      if (n.stationId && String(n.stationId) === stId) return true;
      if (n.stationLabel && normalizeStationKey(n.stationLabel) === stKey)
        return true;
      return false;
    });
    if (hit) return hit;
    // Fallback: any station node matching station id globally
    hit = feed.nodes.find(
      (n) => n.stationId && String(n.stationId) === stId
    );
    return hit || null;
  }

  function statusColor(layerEntry, statusKey) {
    const st = (layerEntry.statuses || []).find((s) => s.key === statusKey);
    return (st && st.color) || "#868e96";
  }

  /** CSS color → rgba() for crop heat overlay */
  function colorWithAlpha(color, alpha) {
    const a = Math.min(1, Math.max(0, Number(alpha) || 0));
    const raw = String(color || "").trim();
    const hex = raw.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hex) {
      let h = hex[1];
      if (h.length === 3) {
        h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      }
      const r = parseInt(h.slice(0, 2), 16);
      const g = parseInt(h.slice(2, 4), 16);
      const b = parseInt(h.slice(4, 6), 16);
      return `rgba(${r},${g},${b},${a})`;
    }
    const rgb = raw.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (rgb) return `rgba(${rgb[1]},${rgb[2]},${rgb[3]},${a})`;
    return raw;
  }

  function simpleMockIndex(str) {
    let h = 0;
    const s = String(str || "");
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }

  function mapLayerFeedKey(layerId) {
    return `${MAP_LAYER_FEED_PREFIX}${layerId}${MAP_LAYER_FEED_SUFFIX}`;
  }

  /** Current place lock for adapters (expertise cell / selected hub). */
  function getPlaceLock() {
    return {
      cellId: expertiseCellId || selectedCellId || null,
      cellLabel: expertiseCellLabel || null,
      shopId: (layout && layout.shopId) || null,
      areaId: null,
      stationId: null,
    };
  }

  /**
   * Cells the adapter may paint (assigned for TMO; all for admin/allCells).
   * @returns {object[]}
   */
  function cellsInAdapterScope() {
    const cells = (layout && layout.cells) || [];
    if (!isSignedIn() || hasAllCellsAccess()) return cells.slice();
    return cells.filter((c) => canAccessCell(c));
  }

  function legendFromRegistry(layerEntry) {
    return (layerEntry.statuses || []).map((s, i) => ({
      key: s.key,
      label: s.label,
      color: s.color,
      order: i,
    }));
  }

  /**
   * Normalize MapLayer.v1: schema, legend, clamp intensity, unknown statuses.
   * @param {object} feed
   * @param {object} layerEntry
   */
  function normalizeMapLayer(feed, layerEntry) {
    if (!feed || typeof feed !== "object") return null;
    const layerId = layerEntry.id;
    const out = {
      schema: "MapLayer.v1",
      layerId: feed.layerId || layerId,
      plantId:
        feed.plantId ||
        (layout && (layout.plantId || layout.plantName)) ||
        "demo-plant",
      scope: feed.scope || {
        shopId: null,
        areaId: null,
        cellId: null,
        stationId: null,
      },
      updatedAt: feed.updatedAt || new Date().toISOString(),
      sourceMode: feed.sourceMode || "mock",
      version: feed.version != null ? feed.version : 1,
      legend:
        Array.isArray(feed.legend) && feed.legend.length
          ? feed.legend
          : legendFromRegistry(layerEntry),
      nodes: Array.isArray(feed.nodes) ? feed.nodes.slice() : [],
    };
    if (feed.emptyReason) out.emptyReason = feed.emptyReason;

    const legendKeys = new Set(out.legend.map((l) => l.key));
    out.nodes = out.nodes.map((n) => {
      const node = Object.assign({}, n);
      if (!node.nodeId) {
        node.nodeId = node.stationId
          ? `${node.cellId || "cell"}:${node.stationId}`
          : String(node.cellId || node.cellLabel || "node");
      }
      if (node.intensity != null) {
        const v = Number(node.intensity);
        node.intensity = Number.isFinite(v)
          ? Math.max(0, Math.min(1, v))
          : 1;
      }
      if (node.status && !legendKeys.has(node.status)) {
        node.status = "unknown";
      }
      if (!node.status) node.status = "unknown";
      return node;
    });
    return out;
  }

  /**
   * Prefer fixture nodes matching place lock; keep out-of-scope if no lock.
   * @param {object} feed MapLayer.v1
   * @param {object} placeLock
   */
  function filterMapLayerToPlace(feed, placeLock) {
    if (!feed || !Array.isArray(feed.nodes)) return feed;
    const lockKey = placeLock && (placeLock.cellLabel || placeLock.cellId);
    if (!lockKey) {
      // No expertise lock: still clamp to session-visible cells for TMO
      if (!hasAllCellsAccess() && isSignedIn()) {
        const allowed = new Set(
          cellsInAdapterScope().map((c) => normalizeCellKey(c.name))
        );
        feed.nodes = feed.nodes.filter((n) => {
          const k = normalizeCellKey(n.cellLabel || n.cellId);
          return !k || allowed.has(k);
        });
      }
      return feed;
    }
    const lockNorm = normalizeCellKey(lockKey);
    // Keep nodes for locked cell + other assigned cells (map still shows heat)
    const allowed = new Set(
      cellsInAdapterScope().map((c) => normalizeCellKey(c.name))
    );
    if (lockNorm) allowed.add(lockNorm);
    feed.nodes = feed.nodes.filter((n) => {
      const k = normalizeCellKey(n.cellLabel || n.cellId);
      return !k || allowed.has(k);
    });
    if (placeLock.cellId || placeLock.cellLabel) {
      feed.scope = feed.scope || {};
      feed.scope.cellId =
        placeLock.cellId ||
        normalizeCellKey(placeLock.cellLabel || "").toLowerCase() ||
        feed.scope.cellId;
    }
    return feed;
  }

  /**
   * Optional localStorage MapLayer.v1 fixture for demo cold-start.
   * @param {string} layerId
   */
  function readLayerFixture(layerId) {
    try {
      const raw = localStorage.getItem(mapLayerFeedKey(layerId));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.schema !== "MapLayer.v1") return null;
      if (parsed.layerId && parsed.layerId !== layerId) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  /**
   * Build layout (neutral) MapLayer — geometry only.
   */
  function buildLayoutMapLayer(placeLock) {
    const layerEntry = getMapLayerEntry("layout");
    const cells = cellsInAdapterScope();
    const nodes = cells.map((cell) => ({
      nodeId: cell.id || normalizeCellKey(cell.name),
      cellId: cell.id || normalizeCellKey(cell.name).toLowerCase(),
      cellLabel: cell.name,
      stationId: null,
      status: "neutral",
      intensity: 0.28,
      label: cell.name,
      source: "opshub.geometry",
      openAppId: null,
      meta: {},
    }));
    return normalizeMapLayer(
      {
        schema: "MapLayer.v1",
        layerId: "layout",
        plantId: (layout && (layout.plantId || layout.plantName)) || "demo-plant",
        scope: {
          shopId: placeLock.shopId,
          areaId: placeLock.areaId,
          cellId: placeLock.cellId,
          stationId: null,
        },
        updatedAt: new Date().toISOString(),
        sourceMode: "derived",
        nodes,
      },
      layerEntry
    );
  }

  /**
   * 5S mock / fixture: station grain + cell rollup.
   * primarySourceKey: 5s.stationAudit
   */
  function build5sMapLayer(placeLock) {
    const layerEntry = getMapLayerEntry("5s");
    const cells = cellsInAdapterScope();
    let anyLive = false;
    const nodes = [];
    cells.forEach((cell) => {
      ensureCellStations(cell);
      const stations = cell.stations || [];
      const total = stations.length || 4;
      const pulse = getCellPulse(cell.name);
      const fiveS = pulse && pulse.fiveS;
      let cellStatus = "unknown";
      let complete = 0;
      let sourceModeLocal = "mock";
      if (fiveS) {
        anyLive = true;
        sourceModeLocal = "derived";
        if (fiveS.auditInProgress || fiveS.status === "audit_open") {
          cellStatus = "partial";
          complete = Math.max(1, Math.floor(total / 2));
        } else if (fiveS.status === "due" || (fiveS.openTags && fiveS.openTags > 0)) {
          cellStatus = "absent";
          complete = 0;
        } else if (fiveS.status === "clear" || fiveS.lastScorePct != null) {
          cellStatus = "complete";
          complete = total;
        } else {
          cellStatus = "partial";
          complete = 1;
        }
      } else {
        const key = normalizeCellKey(cell.name) + "5s";
        const mock = simpleMockIndex(key);
        complete = mock % (total + 1);
        if (total <= 0) cellStatus = "unknown";
        else if (complete >= total) cellStatus = "complete";
        else if (complete > 0) cellStatus = "partial";
        else cellStatus = "absent";
      }
      // Station grain (M2 primary paint when on station map)
      stations.forEach((st, i) => {
        let stStatus;
        if (sourceModeLocal === "derived") {
          if (cellStatus === "complete") stStatus = "complete";
          else if (cellStatus === "absent") stStatus = "absent";
          else stStatus = i < complete ? "complete" : i === complete ? "partial" : "absent";
        } else {
          const m = simpleMockIndex(normalizeCellKey(cell.name) + st.id + "5s");
          stStatus = ["complete", "partial", "absent", "unknown"][m % 4];
          if (stStatus === "complete") complete += 1;
        }
        nodes.push({
          nodeId: `${cell.id || normalizeCellKey(cell.name)}:${st.id}`,
          cellId: cell.id || normalizeCellKey(cell.name).toLowerCase(),
          cellLabel: cell.name,
          stationId: st.id,
          stationLabel: st.name,
          status: stStatus,
          intensity: stStatus === "unknown" ? 0.2 : stStatus === "complete" ? 0.32 : 0.42,
          label: `${st.name} · ${stStatus}`,
          source: sourceModeLocal === "derived" ? "5s.pulse" : "mock",
          openAppId: layerEntry.defaultOpenAppId || "5s-anchor",
          meta: { sourceKey: "5s.stationAudit", live: sourceModeLocal === "derived" },
        });
      });
      if (!stations.length) {
        // ensure complete count from mock when no stations
      } else if (sourceModeLocal !== "derived") {
        complete = nodes.filter(
          (n) =>
            n.stationId &&
            normalizeCellKey(n.cellLabel) === normalizeCellKey(cell.name) &&
            n.status === "complete"
        ).length;
        if (complete >= total) cellStatus = "complete";
        else if (complete > 0) cellStatus = "partial";
        else cellStatus = "absent";
      }
      nodes.push({
        nodeId: cell.id || normalizeCellKey(cell.name),
        cellId: cell.id || normalizeCellKey(cell.name).toLowerCase(),
        cellLabel: cell.name,
        stationId: null,
        status: cellStatus,
        intensity:
          cellStatus === "unknown" ? 0.2 : cellStatus === "complete" ? 0.32 : 0.42,
        label: `${cell.name} · ${complete}/${total} stations audited`,
        source: sourceModeLocal === "derived" ? "5s.pulse" : "mock",
        openAppId: layerEntry.defaultOpenAppId || "5s-anchor",
        meta: {
          complete,
          total,
          sourceKey: "5s.stationAudit",
          live: sourceModeLocal === "derived",
        },
      });
    });
    return normalizeMapLayer(
      {
        schema: "MapLayer.v1",
        layerId: "5s",
        plantId: (layout && (layout.plantId || layout.plantName)) || "demo-plant",
        scope: {
          shopId: placeLock.shopId,
          areaId: placeLock.areaId,
          cellId: placeLock.cellId,
          stationId: null,
        },
        updatedAt: new Date().toISOString(),
        sourceMode: anyLive ? "derived" : "mock",
        nodes,
      },
      layerEntry
    );
  }

  /**
   * Operator heat from OpsMap staff.placement — station grain + cell rollup.
   * primarySourceKey: staff.placement
   */
  function buildOperatorMapLayer(placeLock) {
    const layerEntry = getMapLayerEntry("operator");
    const cells = cellsInAdapterScope();
    let anyReal = false;
    const nodes = [];
    cells.forEach((cell) => {
      ensureCellStations(cell);
      const stations = cell.stations || [];
      let needed =
        stations.reduce((sum, s) => sum + (Number(s.opsNeeded) || 0), 0) +
        (Number(cell.fiveSOpsAssigned) || 0);
      let placed = stations.reduce(
        (sum, s) => sum + (Number(s.opsPlaced) || 0),
        0
      );
      const avail = Number(cell.availableOps);
      let have = placed > 0 ? placed : Number.isFinite(avail) ? avail : 0;
      if (needed > 0 || have > 0) anyReal = true;

      let status = "unknown";
      if (needed <= 0 && have <= 0) status = "unknown";
      else if (needed <= 0 && have > 0) status = "surplus";
      else if (have >= needed) status = have > needed ? "surplus" : "full";
      else if (have > 0) status = "partial";
      else status = "gap";

      let sourceModeLocal = "derived";
      let haveOut = have;
      let neededOut = needed;
      if (status === "unknown") {
        const mock = simpleMockIndex(normalizeCellKey(cell.name));
        status = ["gap", "partial", "full", "surplus"][mock % 4];
        neededOut = 2;
        haveOut =
          status === "full" ? 2 : status === "partial" ? 1 : status === "surplus" ? 3 : 0;
        sourceModeLocal = "mock";
      } else {
        anyReal = true;
      }

      stations.forEach((st, i) => {
        let stNeeded = Number(st.opsNeeded) || 0;
        let stPlaced = Number(st.opsPlaced) || 0;
        let stStatus;
        if (sourceModeLocal === "mock" || (stNeeded <= 0 && stPlaced <= 0)) {
          const m = simpleMockIndex(normalizeCellKey(cell.name) + st.id + "op");
          stStatus = ["gap", "partial", "full", "surplus"][m % 4];
          stNeeded = stNeeded || 2;
          stPlaced =
            stStatus === "full"
              ? stNeeded
              : stStatus === "partial"
                ? 1
                : stStatus === "surplus"
                  ? stNeeded + 1
                  : 0;
        } else if (stNeeded <= 0 && stPlaced > 0) stStatus = "surplus";
        else if (stPlaced >= stNeeded) stStatus = stPlaced > stNeeded ? "surplus" : "full";
        else if (stPlaced > 0) stStatus = "partial";
        else stStatus = "gap";
        nodes.push({
          nodeId: `${cell.id || normalizeCellKey(cell.name)}:${st.id}`,
          cellId: cell.id || normalizeCellKey(cell.name).toLowerCase(),
          cellLabel: cell.name,
          stationId: st.id,
          stationLabel: st.name,
          status: stStatus,
          intensity: 0.4,
          label: `${st.name} · ${stPlaced}/${stNeeded} ops`,
          source: sourceModeLocal === "mock" ? "mock" : "opshub-staff",
          openAppId: null,
          meta: {
            placed: stPlaced,
            needed: stNeeded,
            sourceKey: "staff.placement",
            mock: sourceModeLocal === "mock",
          },
        });
      });

      nodes.push({
        nodeId: cell.id || normalizeCellKey(cell.name),
        cellId: cell.id || normalizeCellKey(cell.name).toLowerCase(),
        cellLabel: cell.name,
        stationId: null,
        status,
        intensity: status === "unknown" ? 0.2 : 0.4,
        label: `${cell.name} · ${haveOut}/${neededOut || "?"} ops`,
        source: sourceModeLocal === "mock" ? "mock" : "opshub-staff",
        openAppId: null,
        meta: {
          placed: haveOut,
          needed: neededOut,
          sourceKey: "staff.placement",
          mock: sourceModeLocal === "mock",
        },
      });
    });
    return normalizeMapLayer(
      {
        schema: "MapLayer.v1",
        layerId: "operator",
        plantId: (layout && (layout.plantId || layout.plantName)) || "demo-plant",
        scope: {
          shopId: placeLock.shopId,
          areaId: placeLock.areaId,
          cellId: placeLock.cellId,
          stationId: null,
        },
        updatedAt: new Date().toISOString(),
        sourceMode: anyReal ? "derived" : "mock",
        nodes,
      },
      layerEntry
    );
  }

  /**
   * Issues mock — station grain + cell rollup.
   * primarySourceKey: mom.openIssues
   */
  function buildIssuesMapLayer(placeLock) {
    const layerEntry = getMapLayerEntry("issues");
    const cells = cellsInAdapterScope();
    let anyLive = false;
    const nodes = [];
    cells.forEach((cell) => {
      ensureCellStations(cell);
      const pulse = getCellPulse(cell.name);
      const mom = pulse && pulse.mom;
      let openCount = 0;
      let maxSeverity = "none";
      let status = "clear";
      let sourceModeLocal = "mock";
      if (mom && mom.openCount != null) {
        anyLive = true;
        sourceModeLocal = "derived";
        openCount = Number(mom.openCount) || 0;
        if (openCount === 0) {
          status = "clear";
          maxSeverity = "none";
        } else if (openCount >= 3) {
          status = "high";
          maxSeverity = "critical";
        } else {
          status = "low";
          maxSeverity = "low";
        }
      } else {
        const key = normalizeCellKey(cell.name) + "mom";
        const mock = simpleMockIndex(key);
        openCount = mock % 5;
        if (openCount === 0) {
          status = "clear";
          maxSeverity = "none";
        } else if (mock % 3 === 0) {
          status = "high";
          maxSeverity = "critical";
        } else {
          status = "low";
          maxSeverity = "low";
        }
      }
      (cell.stations || []).forEach((st, i) => {
        let stStatus;
        let stOpen;
        if (sourceModeLocal === "derived" && openCount === 0) {
          stStatus = "clear";
          stOpen = 0;
        } else {
          const m = simpleMockIndex(normalizeCellKey(cell.name) + st.id + "mom");
          stOpen = m % 3;
          stStatus = stOpen === 0 ? "clear" : m % 4 === 0 ? "high" : "low";
        }
        nodes.push({
          nodeId: `${cell.id || normalizeCellKey(cell.name)}:${st.id}`,
          cellId: cell.id || normalizeCellKey(cell.name).toLowerCase(),
          cellLabel: cell.name,
          stationId: st.id,
          stationLabel: st.name,
          status: stStatus,
          intensity: stStatus === "clear" ? 0.28 : 0.42,
          label:
            stOpen === 0
              ? `${st.name} · clear`
              : `${st.name} · ${stOpen} open`,
          source: sourceModeLocal === "derived" ? "mom.pulse" : "mock",
          openAppId: layerEntry.defaultOpenAppId || "moms-app",
          meta: { openCount: stOpen, sourceKey: "mom.openIssues" },
        });
      });
      nodes.push({
        nodeId: cell.id || normalizeCellKey(cell.name),
        cellId: cell.id || normalizeCellKey(cell.name).toLowerCase(),
        cellLabel: cell.name,
        stationId: null,
        status,
        intensity: status === "clear" ? 0.28 : 0.42,
        label:
          openCount === 0
            ? `${cell.name} · no open issues`
            : `${cell.name} · ${openCount} open (${maxSeverity})`,
        source: sourceModeLocal === "derived" ? "mom.pulse" : "mock",
        openAppId: layerEntry.defaultOpenAppId || "moms-app",
        meta: {
          openCount,
          maxSeverity,
          sourceKey: "mom.openIssues",
          live: sourceModeLocal === "derived",
        },
      });
    });
    return normalizeMapLayer(
      {
        schema: "MapLayer.v1",
        layerId: "issues",
        plantId: (layout && (layout.plantId || layout.plantName)) || "demo-plant",
        scope: {
          shopId: placeLock.shopId,
          areaId: placeLock.areaId,
          cellId: placeLock.cellId,
          stationId: null,
        },
        updatedAt: new Date().toISOString(),
        sourceMode: anyLive ? "derived" : "mock",
        nodes,
      },
      layerEntry
    );
  }

  /**
   * TimeTrack study status — station grain + cell rollup (layer id stdwork).
   * primarySourceKey: timetrack.studyStatus
   */
  function buildStdworkMapLayer(placeLock) {
    const layerEntry = getMapLayerEntry("stdwork");
    const cells = cellsInAdapterScope();
    const bag = loadStdworkBag();
    const hasSnaps = bag && Array.isArray(bag.snapshots) && bag.snapshots.length > 0;
    let anyDerived = false;
    const nodes = [];
    cells.forEach((cell) => {
      ensureCellStations(cell);
      const stations = cell.stations || [];
      let complete = 0;
      const total = stations.length || 0;
      stations.forEach((st) => {
        let stStatus;
        let sourceModeLocal = "mock";
        if (findSnapshotForStation(cell, st)) {
          anyDerived = true;
          sourceModeLocal = "derived";
          stStatus = "complete";
          complete += 1;
        } else if (hasSnaps) {
          anyDerived = true;
          sourceModeLocal = "derived";
          stStatus = "missing";
        } else {
          const mock = simpleMockIndex(
            normalizeCellKey(cell.name) + st.id + "std"
          );
          stStatus = ["missing", "complete", "stale", "unknown"][mock % 4];
          if (stStatus === "complete") complete += 1;
        }
        nodes.push({
          nodeId: `${cell.id || normalizeCellKey(cell.name)}:${st.id}`,
          cellId: cell.id || normalizeCellKey(cell.name).toLowerCase(),
          cellLabel: cell.name,
          stationId: st.id,
          stationLabel: st.name,
          status: stStatus,
          intensity: stStatus === "unknown" ? 0.2 : 0.38,
          label: `${st.name} · ${stStatus}`,
          source: sourceModeLocal === "derived" ? "timetrack" : "mock",
          openAppId: layerEntry.defaultOpenAppId || "timetrack",
          meta: { sourceKey: "timetrack.studyStatus" },
        });
      });
      let status = "unknown";
      let sourceModeLocal = "mock";
      if (total > 0 && (hasSnaps || complete > 0)) {
        anyDerived = true;
        sourceModeLocal = "derived";
        if (complete >= total) status = "complete";
        else if (complete > 0) status = "stale";
        else status = "missing";
      } else if (total > 0) {
        const mock = simpleMockIndex(normalizeCellKey(cell.name) + "std");
        status = ["missing", "complete", "stale", "unknown"][mock % 4];
      }
      nodes.push({
        nodeId: cell.id || normalizeCellKey(cell.name),
        cellId: cell.id || normalizeCellKey(cell.name).toLowerCase(),
        cellLabel: cell.name,
        stationId: null,
        status,
        intensity: status === "unknown" ? 0.2 : 0.38,
        label: `${cell.name} · TimeTrack ${status}`,
        source: sourceModeLocal === "derived" ? "timetrack" : "mock",
        openAppId: layerEntry.defaultOpenAppId || "timetrack",
        meta: {
          complete,
          total,
          sourceKey: "timetrack.studyStatus",
        },
      });
    });
    return normalizeMapLayer(
      {
        schema: "MapLayer.v1",
        layerId: "stdwork",
        plantId: (layout && (layout.plantId || layout.plantName)) || "demo-plant",
        scope: {
          shopId: placeLock.shopId,
          areaId: placeLock.areaId,
          cellId: placeLock.cellId,
          stationId: null,
        },
        updatedAt: new Date().toISOString(),
        sourceMode: anyDerived ? "derived" : "mock",
        nodes,
      },
      layerEntry
    );
  }

  /**
   * Mock / derived builders keyed by primarySourceKey.
   * @param {string} layerId
   * @param {object} placeLock
   * @param {object|null} sess
   */
  function buildMockMapLayer(layerId, placeLock, sess) {
    void sess;
    const entry = getMapLayerEntry(layerId);
    if (!entry || !entry.enabled) {
      return buildLayoutMapLayer(placeLock || getPlaceLock());
    }
    const key = entry.primarySourceKey || "";
    const lock = placeLock || getPlaceLock();
    if (entry.paintMode === "neutral" || layerId === "layout") {
      return buildLayoutMapLayer(lock);
    }
    if (key === "5s.stationAudit" || layerId === "5s") {
      return build5sMapLayer(lock);
    }
    if (key === "staff.placement" || layerId === "operator") {
      return buildOperatorMapLayer(lock);
    }
    if (key === "mom.openIssues" || layerId === "issues") {
      return buildIssuesMapLayer(lock);
    }
    if (key === "timetrack.studyStatus" || layerId === "stdwork") {
      return buildStdworkMapLayer(lock);
    }
    // Unknown source → empty heat with registry empty copy
    return normalizeMapLayer(
      {
        schema: "MapLayer.v1",
        layerId: entry.id,
        plantId: (layout && (layout.plantId || layout.plantName)) || "demo-plant",
        scope: {
          shopId: lock.shopId,
          areaId: lock.areaId,
          cellId: lock.cellId,
          stationId: null,
        },
        updatedAt: new Date().toISOString(),
        sourceMode: "mock",
        emptyReason: entry.emptyCopy || "No adapter for this layer",
        nodes: [],
      },
      entry
    );
  }

  /**
   * O3 shell adapter: loadMapLayer(layerId, placeLock, session) → MapLayer.v1
   * 1 resolve registry (disabled → layout)
   * 2 prefer localStorage fixture
   * 3 else mock/derived builder by primarySourceKey
   * 4 filter to place / assigned cells
   * 5 attach legend
   * 6 return paint-only feed (never unlocks place)
   */
  function loadMapLayer(layerId, placeLock, sess) {
    let entry = getMapLayerEntry(layerId);
    if (!entry || !entry.enabled) {
      entry = getMapLayerEntry(MAP_LAYER_REGISTRY.defaultLayerId);
      layerId = entry.id;
    }
    const lock = placeLock || getPlaceLock();
    const who = sess !== undefined ? sess : session;

    let feed = null;
    const fixture = readLayerFixture(layerId);
    if (fixture) {
      feed = normalizeMapLayer(fixture, entry);
      if (feed) {
        feed.sourceMode = feed.sourceMode === "live" ? "live" : "fixture";
      }
    }
    if (!feed) {
      feed = buildMockMapLayer(layerId, lock, who);
    }
    feed = filterMapLayerToPlace(feed, lock);
    feed = normalizeMapLayer(feed, entry);
    if (
      feed &&
      (!feed.nodes || !feed.nodes.length) &&
      entry.paintMode === "heat" &&
      !feed.emptyReason
    ) {
      feed.emptyReason = entry.emptyCopy || "No paint nodes for this area";
    }
    return feed;
  }

  function refreshActiveMapLayerFeed() {
    activeMapLayerFeed = loadMapLayer(
      activeMapLayerId,
      getPlaceLock(),
      session
    );
    return activeMapLayerFeed;
  }

  /**
   * Find cell-level paint node from active MapLayer feed.
   * @param {object} cell
   * @param {object|null} feed
   */
  function findPaintNodeForCell(cell, feed) {
    if (!cell || !feed || !Array.isArray(feed.nodes)) return null;
    const nameKey = normalizeCellKey(cell.name);
    const idKey = normalizeCellKey(cell.id);
    // Prefer cell-level nodes (no stationId)
    let hit = feed.nodes.find((n) => {
      if (n.stationId) return false;
      const ck = normalizeCellKey(n.cellLabel || n.cellId);
      return ck === nameKey || ck === idKey;
    });
    if (hit) return hit;
    // Roll up station nodes for this cell
    const stationNodes = feed.nodes.filter((n) => {
      const ck = normalizeCellKey(n.cellLabel || n.cellId);
      return ck === nameKey || ck === idKey;
    });
    if (!stationNodes.length) return null;
    // Worst-status rollup for heat
    const priority = {
      high: 5,
      absent: 5,
      gap: 5,
      missing: 5,
      overdue: 5,
      partial: 3,
      low: 3,
      stale: 3,
      surplus: 2,
      full: 1,
      complete: 1,
      clear: 1,
      neutral: 0,
      unknown: 0,
    };
    let worst = stationNodes[0];
    let worstP = priority[worst.status] || 0;
    stationNodes.forEach((n) => {
      const p = priority[n.status] || 0;
      if (p > worstP) {
        worst = n;
        worstP = p;
      }
    });
    return worst;
  }

  /**
   * Cell paint from O3 MapLayer feed (not ad-hoc O2 hashes).
   * @param {object} cell
   * @param {object} layerEntry
   * @param {object|null} feed
   */
  function paintForCell(cell, layerEntry, feed) {
    if (!cell || !layerEntry) {
      return { color: "#3dba7a", status: "neutral", label: "", intensity: 0.28 };
    }
    if (layerEntry.paintMode === "neutral" || layerEntry.id === "layout") {
      return {
        color: cell.color || "#3dba7a",
        status: "neutral",
        label: cell.name,
        intensity: 0.28,
      };
    }

    const node = findPaintNodeForCell(cell, feed || activeMapLayerFeed);
    if (node) {
      const status = node.status || "unknown";
      return {
        color: statusColor(layerEntry, status),
        status,
        label: node.label || cell.name,
        intensity:
          node.intensity != null
            ? Number(node.intensity)
            : status === "unknown"
              ? 0.2
              : 0.4,
        openAppId: node.openAppId || layerEntry.defaultOpenAppId || null,
        meta: node.meta || null,
      };
    }

    // Fallback: rebuild single-layer node if feed missing this cell
    return {
      color: statusColor(layerEntry, "unknown"),
      status: "unknown",
      label: cell.name,
      intensity: 0.2,
    };
  }

  /**
   * Sticky filter chrome (M1). opts.pulse = brief active chip/pill animation.
   * @param {{ pulse?: boolean }} [opts]
   */
  function renderMapLayerChrome(opts) {
    const options = opts || {};
    const bars = document.querySelectorAll(".js-map-layer-bar");
    if (!bars.length) return;

    if (!activeMapLayerFeed || activeMapLayerFeed.layerId !== activeMapLayerId) {
      refreshActiveMapLayerFeed();
    }

    const entry = getMapLayerEntry(activeMapLayerId);
    const layers = enabledMapLayers();
    const feed = activeMapLayerFeed;
    const depthBit =
      mapDepth === "stations"
        ? " · stations"
        : navView === "station" || mapDepth === "station"
          ? " · station"
          : navView === "area" || mapDepth === "zoom"
            ? " · directory"
            : "";
    const pillText = entry
      ? `Filter · ${entry.shortLabel || entry.label}${depthBit}`
      : "Filter";
    const legendSrc =
      feed && Array.isArray(feed.legend) && feed.legend.length
        ? feed.legend
        : (entry && entry.statuses) || [];
    const hasCells = layout && layout.cells && layout.cells.length > 0;
    const nodeCount = feed && feed.nodes ? feed.nodes.length : 0;
    let emptyCopy = "";
    let emptyHidden = true;
    if (entry) {
      if (!hasCells && entry.paintMode === "heat") {
        emptyHidden = false;
        emptyCopy = entry.emptyCopy || "No cells on map — load golden path";
      } else if (entry.id === "layout") {
        emptyHidden = true;
        emptyCopy = "";
      } else if (!nodeCount && entry.paintMode === "heat") {
        emptyHidden = false;
        emptyCopy =
          (feed && feed.emptyReason) ||
          entry.emptyCopy ||
          "No paint nodes for this filter";
      }
    }

    bars.forEach((bar) => {
      bar.hidden = !isSignedIn();
      const chips = bar.querySelector(".map-layer-chips");
      const legend = bar.querySelector(".map-layer-legend");
      const emptyEl = bar.querySelector(".map-layer-empty");
      const pill = bar.querySelector(".map-layer-active-pill");
      if (pill) {
        pill.textContent = pillText;
        if (options.pulse) {
          pill.classList.remove("is-pulse");
          void pill.offsetWidth;
          pill.classList.add("is-pulse");
          window.setTimeout(() => pill.classList.remove("is-pulse"), 500);
        }
      }
      if (chips) {
        chips.innerHTML = layers
          .map((L) => {
            const pressed = L.id === activeMapLayerId ? "true" : "false";
            const stub = L.mvp === false ? " is-stub" : "";
            const title =
              L.mvp === false
                ? `${L.label} (stub — mock/fixture adapter)`
                : `${L.label} map filter · ${L.primarySourceKey || "paint"}`;
            return `<button type="button" class="map-layer-chip${stub}" data-layer-id="${escapeHtml(
              L.id
            )}" aria-pressed="${pressed}" title="${escapeHtml(title)}">${escapeHtml(
              L.shortLabel || L.label
            )}</button>`;
          })
          .join("");
        chips.querySelectorAll("[data-layer-id]").forEach((btn) => {
          btn.addEventListener("click", () => {
            setMapLayer(btn.getAttribute("data-layer-id"));
          });
          if (
            options.pulse &&
            btn.getAttribute("data-layer-id") === activeMapLayerId
          ) {
            btn.classList.add("is-pulse");
            window.setTimeout(() => btn.classList.remove("is-pulse"), 450);
          }
        });
      }
      if (legend && entry) {
        legend.innerHTML = legendSrc
          .slice(0, 5)
          .map(
            (s) =>
              `<span class="map-layer-legend-item"><span class="map-layer-swatch" style="background:${escapeHtml(
                s.color
              )}"></span>${escapeHtml(s.label)}</span>`
          )
          .join("");
      }
      if (emptyEl && entry) {
        emptyEl.hidden = emptyHidden;
        emptyEl.textContent = emptyCopy;
      }
    });

    // O5: dim | hide toggle for role-scoped maps (paint only; never clears place lock)
    const plantBar = $("map-layer-bar");
    let scopeEl = $("map-scope-mode");
    if (plantBar && usesRoleMapScope() && mapDepth === "area" && navView === "map") {
      if (!scopeEl) {
        scopeEl = document.createElement("div");
        scopeEl.id = "map-scope-mode";
        scopeEl.className = "map-scope-mode";
        scopeEl.setAttribute("role", "group");
        scopeEl.setAttribute("aria-label", "Unassigned cells");
        plantBar.appendChild(scopeEl);
      }
      scopeEl.hidden = false;
      const mode = getMapScopeMode();
      scopeEl.innerHTML = `<span class="map-scope-heading">Unassigned</span>
        <button type="button" class="map-scope-chip" data-scope="dim" aria-pressed="${
          mode === "dim" ? "true" : "false"
        }" title="Dim cells outside your assignment (default)">Dim</button>
        <button type="button" class="map-scope-chip" data-scope="hide" aria-pressed="${
          mode === "hide" ? "true" : "false"
        }" title="Hide cells outside your assignment">Hide</button>`;
      scopeEl.querySelectorAll("[data-scope]").forEach((btn) => {
        btn.addEventListener("click", () => {
          setMapScopeMode(btn.getAttribute("data-scope"));
        });
      });
    } else if (scopeEl) {
      scopeEl.hidden = true;
      scopeEl.innerHTML = "";
    }
  }

  /**
   * O4: OpsHome return URL for same area hub.
   * Always re-injects cell place lock; optional map layer for rehydrate.
   * @param {object} cell
   * @param {{ layerId?: string|null, view?: string }} [opts]
   */
  function returnToCellUrl(cell, opts) {
    const options = opts || {};
    const u = new URL(window.location.href);
    // Path stays OpsHub floor map origin (strip any accidental hash)
    u.hash = "";
    if (cell && cell.name) u.searchParams.set("cell", cell.name);
    if (cell && cell.id) u.searchParams.set("cellId", cell.id);
    // Land on cell hub by default so OpsHome completes round-trip to area tools
    const view = options.view != null ? options.view : "hub";
    if (view) u.searchParams.set("view", view);
    else u.searchParams.delete("view");
    const layerId =
      options.layerId !== undefined
        ? options.layerId
        : activeMapLayerId || MAP_LAYER_REGISTRY.defaultLayerId;
    if (layerId && layerId !== MAP_LAYER_REGISTRY.defaultLayerId) {
      u.searchParams.set("layer", layerId);
    } else if (layerId === MAP_LAYER_REGISTRY.defaultLayerId) {
      // Keep layer=layout explicit only if already set; otherwise omit
      if (u.searchParams.has("layer")) u.searchParams.set("layer", layerId);
    }
    if (options.station) u.searchParams.set("station", options.station);
    else if (view !== "station") u.searchParams.delete("station");
    return u.toString();
  }

  /**
   * Resolve cell for tools: explicit arg → selected hub → expertise place lock.
   * Never invent a cell outside assignment.
   * @param {object|null|undefined} cellOrNull
   * @returns {object|null}
   */
  function resolveToolCell(cellOrNull) {
    let cell = cellOrNull || null;
    if (cell && cell.id) {
      const found = layout.cells.find((c) => c.id === cell.id);
      if (found) cell = found;
    }
    if (!cell && selectedCellId) {
      cell = layout.cells.find((c) => c.id === selectedCellId) || null;
    }
    if (!cell && expertiseCellId) {
      cell = layout.cells.find((c) => c.id === expertiseCellId) || null;
    }
    if (!cell && expertiseCellLabel) {
      cell =
        layout.cells.find(
          (c) =>
            normalizeCellKey(c.name) === normalizeCellKey(expertiseCellLabel)
        ) || null;
    }
    if (cell && !canAccessCell(cell)) return null;
    return cell || null;
  }

  /**
   * O4 SSOT: build PlantContext.v1 for a tray open (place lock + returnUrl + session).
   * @param {object} cell
   * @param {{ toolId?: string, stationId?: string|null, stationLabel?: string|null }} [opts]
   */
  function buildPlantContext(cell, opts) {
    const options = opts || {};
    const appRole = sessionRoleForApp(options.toolId || "") || "operator";
    const allowedLabels = session?.allCells
      ? []
      : (session?.assignedCellLabels || []).slice();
    // M2: OpsHome can restore station map when opened from station grain
    const returnView = options.returnView || defaultOpsHomeView();
    const returnUrl = returnToCellUrl(cell, {
      layerId: activeMapLayerId,
      view: returnView,
      station: options.stationLabel || null,
    });
    return {
      schema: "PlantContext.v1",
      plantId: "plant-local",
      hierarchy: {
        shopId: "shop-main",
        areaId: cell.id,
        cellId: cell.id,
        stationId: options.stationId || focusStationId || null,
        methodId: options.methodId || null,
      },
      labels: {
        plant: layout.plantName || "Plant",
        shop: layout.plantName || "Plant",
        area: cell.name,
        cell: cell.name,
        station: options.stationLabel || null,
        method: options.methodLabel || null,
      },
      roleHint: appRole,
      userId: session?.userId || null,
      userName: session?.displayName || null,
      allowedCellLabels: allowedLabels,
      allCells: !!(session && (session.allCells || session.role === "admin")),
      guest: !!(session && session.guest),
      sessionRole: session?.role || null,
      mapLayerId: activeMapLayerId || MAP_LAYER_REGISTRY.defaultLayerId,
      workspaceId: registry?.activeId || null,
      workspaceKind: getActiveMeta()?.kind || "demo",
      workspaceLabel: getActiveMeta()?.label || null,
      source: "opshub",
      returnUrl,
      openedAt: new Date().toISOString(),
    };
  }

  /**
   * Persist place in URL without navigation (hub open / layer switch).
   * @param {object|null} cell
   * @param {{ view?: string|null }} [opts]
   */
  function syncPlaceToUrl(cell, opts) {
    const options = opts || {};
    try {
      const u = new URL(window.location.href);
      if (cell && cell.name) {
        u.searchParams.set("cell", cell.name);
        u.searchParams.set("cellId", cell.id);
      }
      if (options.view != null && options.view !== "") {
        u.searchParams.set("view", options.view);
      } else if (options.view === null) {
        u.searchParams.delete("view");
      }
      if (options.station) {
        u.searchParams.set("station", options.station);
      } else if (options.view && options.view !== "station") {
        u.searchParams.delete("station");
      }
      if (activeMapLayerId && activeMapLayerId !== MAP_LAYER_REGISTRY.defaultLayerId) {
        u.searchParams.set("layer", activeMapLayerId);
      } else {
        u.searchParams.delete("layer");
      }
      history.replaceState(null, "", u.toString());
    } catch (_) {}
  }

  /**
   * Open cell hub. Leaving station map is intentional (hub is tools surface).
   * @param {string} cellId
   * @param {{ stationId?: string, stationLabel?: string, keepStationDepth?: boolean }} [opts]
   */
  function openCell(cellId, opts) {
    const options = opts || {};
    if (defineActive) return;
    if (!isSignedIn()) {
      showView("login");
      toast("Sign in to open a cell");
      return;
    }
    const cell = layout.cells.find((c) => c.id === cellId);
    if (!cell) return;
    if (!canAccessCell(cell)) {
      toast(
        `Not assigned to ${cell.name} — see Admin for area assignment (your cells: ${(
          session.assignedCellLabels || []
        ).join(", ") || "none"})`
      );
      return;
    }
    // O1: opening a cell sets / refreshes area of expertise place lock
    setExpertiseLock(cell);
    ensureCellStations(cell);
    selectedCellId = cellId;
    if (options.stationId) focusStationId = options.stationId;
    // Hub leaves station map depth unless caller preserves it
    if (!options.keepStationDepth) mapDepth = "area";
    $("hub-title").textContent = cell.name;
    $("hub-chip").textContent = `${layout.plantName || "Plant"} · ${cell.name}${
      options.stationLabel ? ` · ${options.stationLabel}` : ""
    }`;
    $("hub-sub").textContent = options.stationLabel
      ? `Station ${options.stationLabel} · golden path tools. OpsHome returns to this area. Use map → Open stations for filter heat.`
      : "Golden path: TimeTrack → Staff stations → 5S → M.O.M. OpsHome returns here. Open stations on the map for filter heat.";
    renderHubPulse(cell);
    renderHubAvailableStaff(cell);
    renderStationSnap(cell);
    renderToolTray(cell);
    showView("hub");
    // O4: deep-link SSOT — cell + optional layer so OpsHome round-trips land here
    syncPlaceToUrl(cell, { view: "hub" });
    renderMapAreaTray();
  }

  function fiveSPulseLabel(fiveS, staffFiveS) {
    if (fiveS) {
      if (fiveS.auditInProgress || fiveS.status === "audit_open") {
        return `5S: audit open${
          fiveS.openTags ? ` · ${fiveS.openTags} tags` : ""
        }`;
      }
      if (fiveS.status === "due") {
        return `5S: audit due${fiveS.openTags ? ` · ${fiveS.openTags} tags` : ""}`;
      }
      if (fiveS.openTags > 0) {
        return `5S: ${fiveS.openTags} open tag${fiveS.openTags === 1 ? "" : "s"}`;
      }
      if (fiveS.lastScorePct != null) {
        return `5S: ${fiveS.lastScorePct}% last walk`;
      }
      if (fiveS.status === "clear") return "5S: clear";
    }
    if (staffFiveS > 0) return `5S: ${staffFiveS} op assigned`;
    return "5S: open tool";
  }

  function fiveSPulseClass(fiveS, staffFiveS) {
    if (fiveS) {
      if (fiveS.auditInProgress || fiveS.status === "audit_open") return "warn";
      if (fiveS.status === "due" || fiveS.openTags > 0) return "warn";
      if (fiveS.status === "clear" || fiveS.lastScorePct != null) return "ok";
    }
    return staffFiveS > 0 ? "ok" : "muted";
  }

  function momPulseLabel(mom) {
    if (!mom || mom.openCount == null) return "M.O.M.: open tool";
    const n = Number(mom.openCount) || 0;
    if (n === 0) return "M.O.M.: 0 open";
    return `M.O.M.: ${n} open`;
  }

  function momPulseClass(mom) {
    if (!mom || mom.openCount == null) return "muted";
    const n = Number(mom.openCount) || 0;
    if (n === 0) return "ok";
    if (n >= 3) return "warn";
    return "ok";
  }

  function renderHubPulse(cell) {
    const el = $("hub-pulse");
    if (!el) return;
    const sum = staffingSummary(cell);
    const tone = staffBalanceTone(sum);
    const pulseClass =
      tone === "ok" ? "ok" : tone === "short" || tone === "warn" ? "warn" : "muted";
    const staffLabel =
      sum.required === 0 && sum.available === 0
        ? "Staff: not set"
        : `Avail ${sum.available} · need ${sum.required} · placed ${sum.placed}`;

    let pulse = getCellPulse(cell.name);
    // First open of golden demo: seed sample chips once so tablet story isn't empty
    if (!pulse && String(cell.name).toUpperCase() === "ASM05" && isDemo()) {
      const bag = loadPulseBag();
      if (!bag.demoSeededAsm05) {
        seedDemoPulse(cell.name);
        const next = loadPulseBag();
        next.demoSeededAsm05 = true;
        savePulseBag(next);
        pulse = getCellPulse(cell.name);
      }
    }

    const fiveSLabel = fiveSPulseLabel(pulse?.fiveS, sum.fiveS);
    const fiveSClass = fiveSPulseClass(pulse?.fiveS, sum.fiveS);
    const momLabel = momPulseLabel(pulse?.mom);
    const momClass = momPulseClass(pulse?.mom);
    const ftqCount = pulse?.ftq?.defectCount;
    const ftqLabel =
      ftqCount != null
        ? `FTQ ${ftqCount} defect${ftqCount === 1 ? "" : "s"}`
        : "FTQ";
    const ftqClass = ftqCount != null && ftqCount > 0 ? "warn" : "muted";

    el.innerHTML = `
      <button type="button" class="pulse-chip ${pulseClass}" data-pulse="staff" title="Open staffing">
        ${escapeHtml(staffLabel)}
      </button>
      <button type="button" class="pulse-chip ${fiveSClass}" data-pulse="5s" title="Open 5S for this cell">
        ${escapeHtml(fiveSLabel)}
      </button>
      <button type="button" class="pulse-chip ${momClass}" data-pulse="mom" title="Open M.O.M. open issues">
        ${escapeHtml(momLabel)}
      </button>
      <button type="button" class="pulse-chip ${ftqClass}" data-pulse="ftq" title="Open FTQ for this cell">
        ${escapeHtml(ftqLabel)}
      </button>
    `;

    el.querySelector('[data-pulse="staff"]')?.addEventListener("click", () =>
      openStaffing(cell.id)
    );
    el.querySelector('[data-pulse="5s"]')?.addEventListener("click", () =>
      openTool("5s-anchor", cell)
    );
    el.querySelector('[data-pulse="mom"]')?.addEventListener("click", () =>
      openTool("moms-app", cell)
    );
    el.querySelector('[data-pulse="ftq"]')?.addEventListener("click", () =>
      openTool("ftq-app", cell)
    );

    // P7: empty-state hints under pulse (no dead ends)
    let emptyEl = $("hub-empty-hint");
    if (!emptyEl) {
      emptyEl = document.createElement("p");
      emptyEl.id = "hub-empty-hint";
      emptyEl.className = "hub-empty-hint";
      el.parentNode?.insertBefore(emptyEl, el.nextSibling);
    }
    const noStudy =
      sum.required === 0 &&
      !(loadStdworkBag().snapshots || []).some((s) => {
        const c = normalizeCellKey(s.labels?.cell || s.hierarchy?.cellId);
        return c === normalizeCellKey(cell.name);
      });
    const staffUnset = sum.required === 0 && sum.placed === 0;
    if (staffUnset || noStudy) {
      emptyEl.hidden = false;
      emptyEl.textContent = noStudy
        ? "No TimeTrack study yet — open Staff and set demand / ops needed manually, or open TimeTrack to capture a rate."
        : "Staffing not set — open Staff to place operators for this shift.";
    } else {
      emptyEl.hidden = true;
      emptyEl.textContent = "";
    }

    // Auth E: operators can request collab without full map power
    let collab = $("btn-request-collab");
    if (!collab) {
      collab = document.createElement("button");
      collab.type = "button";
      collab.id = "btn-request-collab";
      collab.className = "btn btn-ghost";
      collab.style.cssText = "margin-top:0.5rem;min-height:44px";
      el.parentNode?.appendChild(collab);
    }
    if (session && (session.role === "operator" || session.guest)) {
      collab.hidden = false;
      collab.textContent = "Request collab access (notify TMO)";
      collab.onclick = () => requestCollabAccess(cell);
    } else {
      collab.hidden = true;
      collab.onclick = null;
    }
  }

  function renderHubAvailableStaff(cell) {
    const el = $("hub-available-staff");
    if (!el) return;
    el.innerHTML = availableStaffCardHtml(cell, { editable: false });
    $("hub-open-staff")?.addEventListener("click", () => openStaffing(cell.id));
  }

  function renderStationSnap(cell) {
    const el = $("hub-station-snap");
    if (!el) return;
    ensureCellStations(cell);
    if (!cell.stations.length) {
      el.innerHTML = `<p class="help">No stations — open OpsMap · Staff to add.</p>`;
      return;
    }
    el.innerHTML = cell.stations
      .map((s) => {
        if (!s.opsNeededManual) recomputeStationOpsNeeded(s);
        const need = Number(s.opsNeeded) || 0;
        const place = Number(s.opsPlaced) || 0;
        const R = Number(s.unitsPerOpPerHour) || 0;
        const cls = need === 0 ? "" : place >= need ? "full" : "short";
        return `
          <div class="station-snap-card">
            <span class="st-name">${escapeHtml(s.name)}</span>
            <span class="st-meta">Demand <strong>${escapeHtml(
              String(s.demand || 0)
            )}</strong> ${escapeHtml(s.demandUnit || "pcs")}</span>
            <span class="st-meta">${
              R > 0
                ? `R <strong>${R.toFixed(1)}</strong> u/op/h`
                : "No TT rate"
            }</span>
            <span class="st-meta">Need <strong>${need}</strong> ops</span>
            <span class="st-ops ${cls}">${place} placed</span>
          </div>`;
      })
      .join("");
  }

  function renderToolTray(cell) {
    const grid = $("tool-grid");
    if (!grid) return;
    const ordered = tools.slice().sort((a, b) => {
      const ga = a.goldenPath || 99;
      const gb = b.goldenPath || 99;
      return ga - gb;
    });
    if (!ordered.length) {
      grid.innerHTML = `<p class="help">No tools registered.</p>`;
      return;
    }
    grid.innerHTML = ordered
      .map((t) => {
        const internal = t.href === "internal:staffing" || t.id === "staffing";
        const live = internal || (t.href && t.status !== "planned");
        const statusLabel = internal
          ? "in hub"
          : live
            ? t.status || "open"
            : "planned";
        const step =
          t.goldenPath != null
            ? `<span class="tool-step">Step ${t.goldenPath}</span>`
            : "";
        return `
          <button type="button" class="tool-card ${
            t.goldenPath ? "golden" : ""
          }" data-tool="${escapeHtml(t.id)}" ${live ? "" : "disabled"}>
            ${step}
            <span class="tool-icon" aria-hidden="true">${escapeHtml(t.icon || "·")}</span>
            <span class="tool-name">${escapeHtml(t.displayName)}</span>
            <span class="tool-desc">${escapeHtml(t.oneLiner || "")}</span>
            <span class="tool-status ${live ? "live" : ""}">${escapeHtml(
              statusLabel
            )}</span>
          </button>`;
      })
      .join("");

    grid.querySelectorAll(".tool-card[data-tool]").forEach((btn) => {
      const toolId = btn.getAttribute("data-tool");
      // Long-press / right-click: force new tab (desk / postMessage staffing)
      let pressTimer = null;
      let longPressFired = false;
      btn.addEventListener("click", (e) => {
        if (longPressFired) {
          e.preventDefault();
          longPressFired = false;
          return;
        }
        openTool(toolId, cell);
      });
      btn.addEventListener("pointerdown", (e) => {
        if (e.button != null && e.button !== 0) return;
        longPressFired = false;
        pressTimer = setTimeout(() => {
          pressTimer = null;
          longPressFired = true;
          openTool(toolId, cell, { forceNewTab: true });
          toast("Opened in new tab (long-press)");
        }, 550);
      });
      const clearPress = () => {
        if (pressTimer) clearTimeout(pressTimer);
        pressTimer = null;
      };
      btn.addEventListener("pointerup", clearPress);
      btn.addEventListener("pointerleave", clearPress);
      btn.addEventListener("pointercancel", clearPress);
      btn.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        openTool(toolId, cell, { forceNewTab: true });
        toast("Opened in new tab");
      });
      btn.title =
        (btn.getAttribute("data-base-title") || btn.title || toolId) +
        " · tap = same tab · long-press/right-click = new tab";
    });
  }

  function preferNewTabOpen() {
    try {
      return localStorage.getItem(OPEN_NEW_TAB_KEY) === "1";
    } catch (_) {
      return false;
    }
  }

  function setPreferNewTabOpen(on) {
    try {
      localStorage.setItem(OPEN_NEW_TAB_KEY, on ? "1" : "0");
    } catch (_) {}
  }

  /** Guest-Wi‑Fi phone share: one origin, tools mounted under prefixes. */
  const PHONE_SHARE_MOUNTS = {
    timetrack: "/__tt/TimeTrackv4.html",
    "5s-anchor": "/__5s/",
    "moms-app": "/__mom/",
    "ftq-app": "/__ftq/",
  };

  function isPhoneShareOrigin() {
    const h = (window.location.hostname || "").toLowerCase();
    const p = String(window.location.port || "");
    if (p === "8780") return true;
    if (h.endsWith(".trycloudflare.com")) return true;
    if (h.endsWith(".loca.lt") || h.includes("ngrok")) return true;
    return false;
  }

  /** L0: phone opens LAN IP; tools.json still lists 127.0.0.1 — rewrite host only. */
  function rewriteToolHrefForClient(href) {
    if (!href || typeof href !== "string") return href;
    try {
      const u = new URL(href, window.location.href);
      if (u.protocol !== "http:" && u.protocol !== "https:") return href;
      const host = (u.hostname || "").toLowerCase();
      if (host === "127.0.0.1" || host === "localhost" || host === "0.0.0.0") {
        u.hostname = window.location.hostname;
        if (isPhoneShareOrigin()) {
          u.port = window.location.port || (u.protocol === "https:" ? "" : u.port);
        }
      }
      return u.toString();
    } catch (_) {
      return href;
    }
  }

  function resolveToolBaseUrl(tool) {
    if (tool && isPhoneShareOrigin() && PHONE_SHARE_MOUNTS[tool.id]) {
      return new URL(PHONE_SHARE_MOUNTS[tool.id], window.location.origin).toString();
    }
    let raw;
    if (tool.id === "timetrack") {
      try {
        const override = localStorage.getItem("opshub_timetrack_url");
        if (override) raw = override;
      } catch (_) {}
      if (!raw) {
        // Prefer tools.json href when set (http local); never default to file:// from http origin
        if (tool.href && !String(tool.href).startsWith("file:")) raw = tool.href;
        else raw = DEFAULT_TIMETRACK_URL;
      }
    } else if (tool.id === "5s-anchor") {
      raw = tool.href || "http://127.0.0.1:5175/";
    } else if (tool.id === "moms-app") {
      raw = tool.href || "http://127.0.0.1:5176/";
    } else if (tool.id === "ftq-app") {
      raw = tool.href || "http://127.0.0.1:5177/";
    } else {
      raw = tool.href;
    }
    return rewriteToolHrefForClient(raw);
  }

  /** Quick check that a local tool origin answers (same-machine pilot). */
  async function probeToolReachable(toolId, baseUrl) {
    if (!baseUrl || String(baseUrl).startsWith("file:")) return false;
    const probeUrl = isPhoneShareOrigin()
      ? baseUrl
      : rewriteToolHrefForClient(TOOL_PROBE[toolId] || baseUrl);
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 1800);
      const res = await fetch(probeUrl, {
        method: "GET",
        mode: "no-cors",
        cache: "no-store",
        signal: ctrl.signal,
      });
      clearTimeout(t);
      // no-cors → opaque; if fetch didn't throw, something answered
      return true;
    } catch (_) {
      return false;
    }
  }

  function toolDownHint(toolId) {
    if (toolId === "timetrack") {
      return "TimeTrack not on :8771 — re-run Open OpsHub Floor Map.command (static demo serve)";
    }
    if (toolId === "5s-anchor") {
      return "5S not on :5175 — re-run Open OpsHub Floor Map.command (serves dist/). Or: npm run build then re-open";
    }
    if (toolId === "moms-app") {
      return "M.O.M. not on :5176 — re-run Open OpsHub Floor Map.command (serves dist/). Or: npm run build then re-open";
    }
    if (toolId === "ftq-app") {
      return "FTQ not on :5177 — re-run Open OpsHub Floor Map.command or Open FTQ.command (serves dist/).";
    }
    return "Tool server not reachable — re-run Open OpsHub Floor Map.command";
  }

  /**
   * Open a specialist tool with PlantContext.
   * O4: always re-injects place lock + returnUrl (same area hub + optional layer).
   * Default: same-tab (Perspective-style navigate). Desk: new tab for postMessage.
   * @param {string} toolId
   * @param {object|null} [cellArg]
   * @param {{ forceNewTab?: boolean, stationId?: string|null, stationLabel?: string|null, returnView?: string|null }} [opts]
   */
  async function openTool(toolId, cellArg, opts) {
    const options = opts || {};
    // O4: resolve cell from arg or place lock — never open without place when expertise required
    const cell = resolveToolCell(cellArg);
    if (!cell) {
      if (needsForcedAreaPick() || (!expertiseCellId && !expertiseCellLabel && !selectedCellId)) {
        toast("Pick your area first, then open tools");
        if (isSignedIn()) showView("area-pick");
        return;
      }
      toast("No cell locked — open a cell on the map first");
      return;
    }

    ensureCellStations(cell);
    // Refresh place lock so return path matches the cell we open for
    setExpertiseLock(cell);
    selectedCellId = cell.id;
    if (options.stationId) focusStationId = options.stationId;
    const returnView = options.returnView || defaultOpsHomeView();
    // Keep URL at station/area-zoom so OpsHome restores the directory
    syncPlaceToUrl(cell, {
      view:
        returnView === "station"
          ? "station"
          : returnView === "stations"
            ? "stations"
            : "area",
      station: options.stationLabel || null,
    });

    const tool = tools.find((t) => t.id === toolId);
    if (!tool) {
      toast("Unknown tool");
      return;
    }

    // Internal: OpsMap staffing board (only tool that lives inside OpsHub)
    if (tool.id === "staffing" || tool.href === "internal:staffing") {
      openStaffing(cell.id);
      return;
    }

    if (!tool.href || tool.status === "planned") {
      toast("Tool not available yet");
      return;
    }

    if (!canAccessCell(cell)) {
      toast(`Not assigned to ${cell.name}`);
      return;
    }
    if (sessionRoleId() === "tech" && !techMayUseCell(cell)) {
      toast(`${cell.name} is still a draft — WTL must approve before tech tools`);
      return;
    }

    const appRole = sessionRoleForApp(tool.id) || "operator";
    const isOpOrGuest =
      appRole === "operator" || !!(session && (session.role === "operator" || session.guest));
    const allowedLabels = session?.allCells
      ? []
      : (session?.assignedCellLabels || []).slice();

    // O4 / Auth C1: full PlantContext + PlantSession re-injected every open
    const ctx = buildPlantContext(cell, {
      toolId: tool.id,
      stationId: options.stationId || focusStationId || null,
      stationLabel: options.stationLabel || null,
      methodId: options.methodId || null,
      methodLabel: options.methodLabel || null,
      returnView,
    });
    const returnUrl = ctx.returnUrl;
    try {
      sessionStorage.setItem("plantforge.context.v1", JSON.stringify(ctx));
      if (session) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      }
    } catch (_) {}

    let base = resolveToolBaseUrl(tool);
    // Browsers block opening file:// from http:// OpsHub — force HTTP local or cloud
    if (String(base).startsWith("file:")) {
      base = DEFAULT_TIMETRACK_URL;
      toast("Using HTTP TimeTrack (:8771) — file:// blocked from OpsHub");
    }

    const reachable = await probeToolReachable(tool.id, base);
    if (!reachable) {
      // TimeTrack: optional cloud fallback when local serve is down
      if (tool.id === "timetrack" && tool.hrefCloud) {
        const cloudOk = confirm(
          "Local TimeTrack (:8771) is not running.\n\nOpen cloud TimeTrack instead?\n(postMessage staffing works best with local TT)\n\nCancel = stay here and start: Open OpsHub Floor Map.command"
        );
        if (cloudOk) {
          base = tool.hrefCloud || TIMETRACK_CLOUD_URL;
        } else {
          toast(toolDownHint(tool.id));
          return;
        }
      } else {
        toast(toolDownHint(tool.id));
        return;
      }
    }

    let url;
    try {
      if (base.startsWith("file:")) {
        url = new URL(base);
      } else {
        url = new URL(base, window.location.href);
      }
    } catch (_) {
      toast("Bad tool URL");
      return;
    }

    // Prefer human cell name for app area codes (ASM05)
    url.searchParams.set("plant", "plant-local");
    url.searchParams.set("area", cell.name);
    url.searchParams.set("cell", cell.name);
    url.searchParams.set("areaId", cell.id);
    url.searchParams.set("cellId", cell.id);
    url.searchParams.set("areaLabel", cell.name);
    url.searchParams.set("source", "opshub");
    if (registry?.activeId) {
      url.searchParams.set("workspaceId", registry.activeId);
    }
    const wsMeta = getActiveMeta();
    if (wsMeta?.kind) url.searchParams.set("workspaceKind", wsMeta.kind);
    // O4: returnUrl always same-area hub (+ layer); query SSOT for OpsHome CTA
    url.searchParams.set("returnUrl", returnUrl);
    url.searchParams.set("role", appRole);
    if (activeMapLayerId) {
      url.searchParams.set("mapLayer", activeMapLayerId);
    }
    if (session?.userId) url.searchParams.set("userId", session.userId);
    if (session?.displayName) {
      url.searchParams.set("userName", session.displayName);
    }
    if (allowedLabels.length) {
      url.searchParams.set("allowedCells", allowedLabels.join(","));
    }
    if (session?.allCells || session?.role === "admin") {
      url.searchParams.set("allCells", "1");
    }
    if (session?.guest) url.searchParams.set("guest", "1");
    if (session?.role) url.searchParams.set("sessionRole", session.role);
    if (options.stationId) url.searchParams.set("station", options.stationId);
    if (options.stationLabel) {
      url.searchParams.set("stationLabel", options.stationLabel);
    }
    if (options.methodId) url.searchParams.set("method", options.methodId);
    if (options.methodLabel) {
      url.searchParams.set("methodLabel", options.methodLabel);
    }
    if (tool.id === "timetrack") {
      const tree = placeTreeForCell(cell);
      if (tree && Array.isArray(tree.stations) && tree.stations.length) {
        const packed = tree.stations
          .filter((s) => s && s.status !== "rejected")
          .map((s) => `${s.stationLabel || ""}:${s.status || "approved"}`)
          .join(",");
        if (packed) url.searchParams.set("placeStations", packed);
      }
    }

    if (tool.id === "5s-anchor") {
      // Session role maps to 5S; operators get op audit, TMO+ supervisor path
      url.pathname = url.pathname.replace(/\/?$/, "/");
      url.searchParams.set("area", cell.name);
      url.searchParams.set("areaLabel", cell.name);
      // Operators/guest: guided op audit; TMO+: still land on audit run (supervisor powers)
      url.searchParams.set("start", "audit");
    }
    if (tool.id === "moms-app") {
      // Session role (operator vs tmo+) drives board field matrix
      url.searchParams.set("view", "open");
      url.searchParams.set("cellName", cell.name);
    }
    if (tool.id === "timetrack") {
      // Auth C4: operators/guest open view-completed (ungated); TMO+ keep capture cold-open
      if (isOpOrGuest) {
        url.searchParams.set("mode", "view");
      }
    }

    const href = url.toString();
    const useNewTab = !!(options.forceNewTab) || preferNewTabOpen();

    if (useNewTab) {
      // New tab keeps window.opener for PlantFact postMessage (desk / staffing rate path)
      const win = window.open(
        href,
        "_blank",
        tool.id === "timetrack" ||
          tool.id === "5s-anchor" ||
          tool.id === "moms-app"
          ? undefined
          : "noopener"
      );
      if (!win) {
        toast("Popup blocked — allow popups, or turn off new-tab in Admin → Data");
        return;
      }
      toast(`New tab · ${tool.displayName} · ${cell.name}`);
      return;
    }

    // Same-tab: floor / Perspective analog — use OpsHome CTA to return
    toast(`${tool.displayName} · ${cell.name}…`);
    window.location.assign(href);
  }

  /**
   * O4: compact tool tray on map when area of expertise is locked.
   * Lens chips stay paint-only; these open full apps with same place lock.
   */
  function renderMapAreaTray() {
    const tray = $("map-area-tray");
    const grid = $("map-area-tool-grid");
    const title = $("map-area-tray-title");
    if (!tray || !grid) return;

    const cell = resolveToolCell(null);
    const locked = !!(expertiseCellId || expertiseCellLabel);
    const show =
      isSignedIn() &&
      locked &&
      navView === "map" &&
      mapDepth !== "area" &&
      !defineActive;

    tray.hidden = !show;
    if (!show) {
      grid.innerHTML = "";
      return;
    }

    const label = (cell && cell.name) || expertiseCellLabel || "Area";
    if (title) title.textContent = `${label} · tools`;

    const ordered = (tools || []).slice().sort((a, b) => {
      const ga = a.goldenPath || 99;
      const gb = b.goldenPath || 99;
      return ga - gb;
    });

    grid.innerHTML = ordered
      .map((t) => {
        const internal = t.href === "internal:staffing" || t.id === "staffing";
        const live = internal || (t.href && t.status !== "planned");
        return `<button type="button" class="map-area-tool-chip" data-tool="${escapeHtml(
          t.id
        )}" ${live ? "" : "disabled"} title="${escapeHtml(
          t.displayName || t.id
        )} · opens with place lock"><span class="chip-icon" aria-hidden="true">${escapeHtml(
          t.icon || "·"
        )}</span>${escapeHtml(t.displayName || t.id)}</button>`;
      })
      .join("");

    grid.querySelectorAll(".map-area-tool-chip[data-tool]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const toolId = btn.getAttribute("data-tool");
        // Always re-resolve place lock cell at click time
        openTool(toolId, resolveToolCell(cell));
      });
    });

    const hubBtn = $("btn-map-area-hub");
    if (hubBtn) {
      hubBtn.onclick = () => {
        const c = resolveToolCell(cell);
        if (c) openCell(c.id);
        else toast("Load this cell on the map to open hub");
      };
    }
  }

  // ── OpsMap staffing ──────────────────────────────────────
  function openStaffing(cellId) {
    const cell =
      layout.cells.find((c) => c.id === cellId) || resolveToolCell(null);
    if (!cell) {
      toast("No cell locked for staffing");
      return;
    }
    if (!canAccessCell(cell)) {
      toast(`Not assigned to ${cell.name}`);
      return;
    }
    // O4: keep place lock while using in-shell staff board
    setExpertiseLock(cell);
    // Operators / guest: view-only messaging (writes still work locally for demo; matrix later)
    if (session && (session.role === "operator" || session.guest)) {
      toast("Operator view — staffing edits are for TMO+ (demo allows open)");
    }
    ensureCellStations(cell);
    applyStdworkBagToLayout();
    selectedCellId = cell.id;
    $("staff-title").textContent = `${cell.name} · Staff stations`;
    $("staff-chip").textContent = `${layout.plantName || "Plant"} · ${cell.name} · OpsMap`;
    const sub = document.querySelector("#view-staff .hub-sub");
    if (sub) {
      sub.innerHTML =
        "Demand + TimeTrack rate → <strong>ops recommended</strong> → place. " +
        "N = ceil(D ÷ (R × H × OR)). Manual ops needed still works without a study.";
    }
    renderStaffStations(cell);
    showView("staff");
    syncPlaceToUrl(cell, { view: "hub" });
  }

  function renderAvailableStaffEditor(cell) {
    const el = $("staff-available");
    if (!el) return;
    el.innerHTML = availableStaffCardHtml(cell, { editable: true });
    const input = $("available-ops-input");
    if (input) {
      input.addEventListener("change", () => {
        cell.availableOps = Math.max(0, parseInt(input.value, 10) || 0);
        saveLayout();
        renderStaffStations(cell);
        toast(`Available staff: ${cell.availableOps}`);
      });
    }
  }

  function renderStaffStations(cell) {
    const root = $("staff-stations");
    if (!root) return;
    ensureCellStations(cell);
    renderAvailableStaffEditor(cell);
    root.innerHTML = cell.stations
      .map((s, idx) => {
        const R = Number(s.unitsPerOpPerHour) || 0;
        const H = Number(s.demandWindowHours) || DEFAULT_DEMAND_WINDOW_HOURS;
        const OR = Number(s.orTarget) > 0 ? Number(s.orTarget) : 1;
        const D = Number(s.demand) || 0;
        const autoN = R > 0 ? computeOpsNeeded(D, R, H, OR) : 0;
        if (!s.opsNeededManual && R > 0) {
          s.opsNeeded = autoN;
        }
        const need = Number(s.opsNeeded) || 0;
        const place = Number(s.opsPlaced) || 0;
        const status =
          need === 0 && place === 0
            ? R > 0
              ? "Set demand to compute ops"
              : "Set demand & ops needed"
            : place >= need && need > 0
              ? "✓ Fully staffed"
              : `${Math.max(0, need - place)} more op(s) needed`;
        const statusColor =
          need > 0 && place >= need
            ? "var(--accent)"
            : place > 0
              ? "var(--amber)"
              : "var(--muted)";
        const rateBlock =
          R > 0
            ? `<div class="rate-chip ok">
                <strong>From TimeTrack:</strong>
                ${R.toFixed(1)} u/op/h
                ${
                  s.rateStudyName
                    ? ` · “${escapeHtml(String(s.rateStudyName))}”`
                    : ""
                }
                ${s.opsNeededManual ? " · <em>ops manual</em>" : " · auto ops"}
              </div>
              <p class="rate-math help">
                N = ceil(${D || "D"} ÷ (${R.toFixed(1)} × ${H} × ${OR}))
                ${autoN > 0 ? ` → <strong>${autoN} ops</strong>` : ""}
              </p>`
            : `<div class="rate-chip muted">No TimeTrack rate — enter ops needed manually (or inject demo rate)</div>`;

        return `
          <article class="staff-card" data-st-idx="${idx}">
            <h3>${escapeHtml(s.name)}</h3>
            ${rateBlock}
            <div class="staff-grid">
              <label>Station name
                <input type="text" data-field="name" value="${escapeHtml(s.name)}" maxlength="40" />
              </label>
              <label>Customer demand (units / window)
                <input type="number" data-field="demand" min="0" step="1" value="${D}" />
              </label>
              <label>Available hours H
                <input type="number" data-field="demandWindowHours" min="0" step="0.01" value="${H}" />
              </label>
              <label>OR target
                <input type="number" data-field="orTarget" min="0.01" max="1" step="0.01" value="${OR}" />
              </label>
              <label>Ops needed ${R > 0 && !s.opsNeededManual ? "(auto)" : ""}
                <input type="number" data-field="opsNeeded" min="0" step="1" value="${need}" />
              </label>
              <label>Ops placed
                <input type="number" data-field="opsPlaced" min="0" step="1" value="${place}" />
              </label>
            </div>
            <div class="staff-footer">
              <button type="button" class="btn btn-primary" data-place-need>Place = recommended</button>
              ${
                R > 0
                  ? `<button type="button" class="btn" data-use-auto>Use auto N</button>`
                  : `<button type="button" class="btn" data-inject-demo>Demo R=6</button>`
              }
              <button type="button" class="btn btn-ghost" data-clear-place>Clear placed</button>
              <button type="button" class="btn btn-danger" data-remove-st>Remove</button>
              <span class="staff-status" style="color:${statusColor}">${escapeHtml(
                status
              )}</span>
            </div>
          </article>`;
      })
      .join("");

    // Five S ops assignment on cell
    root.innerHTML += `
      <article class="staff-card">
        <h3>5S resource</h3>
        <p class="help" style="margin-top:0">Optional: ops assigned to 5S audit for this cell (golden path: 1 op).</p>
        <div class="staff-grid" style="grid-template-columns:1fr 1fr">
          <label>Ops for 5S audit
            <input type="number" id="five-s-ops" min="0" step="1" value="${
              Number(cell.fiveSOpsAssigned) || 0
            }" />
          </label>
        </div>
      </article>`;

    root.querySelectorAll(".staff-card[data-st-idx]").forEach((card) => {
      const idx = parseInt(card.getAttribute("data-st-idx"), 10);
      card.querySelectorAll("input[data-field]").forEach((input) => {
        input.addEventListener("change", () => {
          const field = input.getAttribute("data-field");
          let val = input.value;
          if (field === "name") {
            cell.stations[idx][field] = val;
          } else if (field === "demandWindowHours" || field === "orTarget") {
            val = Math.max(0, parseFloat(val) || 0);
            cell.stations[idx][field] = val;
            if (field !== "opsNeeded") {
              // demand/H/OR change → recompute when auto
              recomputeStationOpsNeeded(cell.stations[idx]);
            }
          } else if (field === "opsNeeded") {
            val = Math.max(0, parseInt(val, 10) || 0);
            cell.stations[idx].opsNeeded = val;
            cell.stations[idx].opsNeededManual = true;
          } else if (field === "demand") {
            val = Math.max(0, parseInt(val, 10) || 0);
            cell.stations[idx].demand = val;
            recomputeStationOpsNeeded(cell.stations[idx]);
          } else {
            val = Math.max(0, parseInt(val, 10) || 0);
            cell.stations[idx][field] = val;
          }
          saveLayout();
          renderStaffStations(cell);
        });
      });
      card.querySelector("[data-place-need]")?.addEventListener("click", () => {
        const st = cell.stations[idx];
        recomputeStationOpsNeeded(st);
        st.opsPlaced = Number(st.opsNeeded) || 0;
        saveLayout();
        renderStaffStations(cell);
        toast(`Placed ${st.opsPlaced} ops on ${st.name}`);
      });
      card.querySelector("[data-use-auto]")?.addEventListener("click", () => {
        const st = cell.stations[idx];
        st.opsNeededManual = false;
        recomputeStationOpsNeeded(st);
        saveLayout();
        renderStaffStations(cell);
        toast(`Auto ops needed = ${st.opsNeeded}`);
      });
      card.querySelector("[data-inject-demo]")?.addEventListener("click", () => {
        injectDemoRate(cell, idx, 6);
        // set demand 100 if empty so N=2 with H=8.33
        const st = cell.stations[idx];
        if (!(Number(st.demand) > 0)) {
          st.demand = 100;
          st.demandWindowHours = DEFAULT_DEMAND_WINDOW_HOURS;
          st.opsNeededManual = false;
          recomputeStationOpsNeeded(st);
          saveLayout();
        }
        renderStaffStations(cell);
      });
      card.querySelector("[data-clear-place]")?.addEventListener("click", () => {
        cell.stations[idx].opsPlaced = 0;
        saveLayout();
        renderStaffStations(cell);
      });
      card.querySelector("[data-remove-st]")?.addEventListener("click", () => {
        if (cell.stations.length <= 1) {
          toast("Keep at least one station");
          return;
        }
        if (!confirm("Remove this station?")) return;
        cell.stations.splice(idx, 1);
        saveLayout();
        renderStaffStations(cell);
      });
    });

    const fiveInput = $("five-s-ops");
    if (fiveInput) {
      fiveInput.addEventListener("change", () => {
        cell.fiveSOpsAssigned = Math.max(0, parseInt(fiveInput.value, 10) || 0);
        saveLayout();
        renderStaffStations(cell);
        toast("5S ops saved");
      });
    }
  }

  function addStationToSelected() {
    const cell = getSelectedCell();
    if (!cell) return;
    const n = cell.stations.length + 1;
    cell.stations.push(defaultStation(`Station ${n}`, 0, 0));
    saveLayout();
    renderStaffStations(cell);
  }

  // ── admin modal ──────────────────────────────────────────
  function phonePageUrl() {
    const u = new URL(window.location.href);
    u.hash = "";
    return u.origin + "/" + (u.search || "");
  }

  function isLoopbackHost() {
    const h = (window.location.hostname || "").toLowerCase();
    return h === "127.0.0.1" || h === "localhost" || h === "::1";
  }

  function slashUrl(url) {
    if (!url) return "";
    const s = String(url);
    return s.endsWith("/") ? s : s + "/";
  }

  function isLoopbackUrl(url) {
    return /127\.0\.0\.1|localhost|::1/i.test(String(url || ""));
  }

  async function probeHttpAlive(url) {
    if (!url) return false;
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 2200);
      await fetch(url, {
        method: "GET",
        mode: "no-cors",
        cache: "no-store",
        signal: ctrl.signal,
      });
      clearTimeout(t);
      return true;
    } catch (_) {
      return false;
    }
  }

  async function loadShareManifest() {
    try {
      const share = await fetch("./phone-share.json?ts=" + Date.now(), {
        cache: "no-store",
      });
      if (share.ok) return await share.json();
    } catch (_) {}
    return null;
  }

  async function loadLanManifest() {
    try {
      const res = await fetch("./lan.json?ts=" + Date.now(), { cache: "no-store" });
      if (res.ok) return await res.json();
    } catch (_) {}
    return null;
  }

  async function resolveConnectHints() {
    const here = slashUrl(window.location.origin + "/");
    const share = await loadShareManifest();
    const lan = await loadLanManifest();
    const lanIp = lan && lan.lanIp ? String(lan.lanIp) : "";
    let homeLan = "";
    if (share && share.lanUrl && !isLoopbackUrl(share.lanUrl)) {
      homeLan = slashUrl(share.lanUrl);
    } else if (lanIp) {
      homeLan = `http://${lanIp}:8780/`;
    }
    const floorLan =
      lan && lan.floorUrl && !isLoopbackUrl(lan.floorUrl)
        ? slashUrl(lan.floorUrl)
        : "";
    const publicRaw = share && share.publicUrl ? String(share.publicUrl) : "";
    let publicLive = false;
    if (publicRaw && /^https:/i.test(publicRaw) && !isPhoneShareOrigin()) {
      publicLive = await probeHttpAlive(publicRaw);
    } else if (publicRaw && isPhoneShareOrigin() && /^https:/i.test(window.location.origin)) {
      publicLive = true;
    }
    const shareUp = !!(share && (share.port === 8780 || share.proxyUrl));
    let recommended = here;
    if (isPhoneShareOrigin()) {
      recommended = isLoopbackHost() && homeLan ? homeLan : here;
    } else if (shareUp && homeLan) {
      recommended = homeLan;
    } else if (publicLive) {
      recommended = slashUrl(publicRaw);
    } else if (!isLoopbackHost()) {
      recommended = here;
    } else if (floorLan) {
      recommended = floorLan;
    }
    return {
      recommended,
      homeLan,
      floorLan,
      publicUrl: publicLive ? slashUrl(publicRaw) : "",
      publicStale: !!(publicRaw && !publicLive),
      shareUp,
    };
  }

  async function resolvePhoneUrl() {
    const hints = await resolveConnectHints();
    return hints.recommended;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        return true;
      } catch (e) {
        return false;
      }
    }
  }

  async function renderFieldPanel() {
    const hints = await resolveConnectHints();
    const url = hints.recommended;
    const loginEl = $("login-lan-url");
    const fieldEl = $("field-lan-url");
    if (loginEl) loginEl.textContent = url;
    if (fieldEl) fieldEl.textContent = url;
    const loginHint = $("login-lan-hint");
    if (loginHint) {
      loginHint.textContent = hints.shareUp
        ? hints.publicUrl
          ? `Home: ${hints.homeLan || "LAN :8780"} · Guest HTTPS is live. Copy uses home LAN when share is up.`
          : `Home Wi‑Fi: ${hints.homeLan || url}. Guest HTTPS is not live — do not reuse an old trycloudflare bookmark.`
        : "Start Open OpsHub Phone Share.command. Home uses http://<Mac-LAN>:8780/. Isolated guest Wi‑Fi needs the new HTTPS line in Terminal.";
    }
    const hint = $("field-lan-hint");
    if (hint) {
      if (hints.publicStale) {
        hint.textContent =
          "Stale trycloudflare ignored. Copy uses home LAN :8780 (or floor LAN if share is down). Re-run Phone Share after a Wi‑Fi change for a new HTTPS URL.";
      } else if (hints.shareUp && hints.homeLan) {
        hint.textContent =
          "Home / same Wi‑Fi: use LAN :8780 (copied). Isolated guest Wi‑Fi: only a live HTTPS URL from Terminal — old bookmarks die when Wi‑Fi changes.";
      } else if (isLoopbackHost() && isLoopbackUrl(url)) {
        hint.textContent =
          "Guest Wi‑Fi often blocks phone→Mac. Double-click Open OpsHub Phone Share.command for an https link, or join the phone’s hotspot.";
      } else {
        hint.textContent =
          "You are already on the share/LAN host — keep using this URL on the phone.";
      }
    }
    const homeLine = $("field-lan-home");
    if (homeLine) {
      homeLine.hidden = !hints.homeLan;
      homeLine.textContent = hints.homeLan ? `Home LAN: ${hints.homeLan}` : "";
    }
    const guestLine = $("field-lan-guest");
    if (guestLine) {
      if (hints.publicUrl) {
        guestLine.hidden = false;
        guestLine.textContent = `Guest HTTPS (live): ${hints.publicUrl}`;
      } else if (hints.publicStale) {
        guestLine.hidden = false;
        guestLine.textContent = "Guest HTTPS: dead / stale — not offered.";
      } else {
        guestLine.hidden = true;
        guestLine.textContent = "";
      }
    }
    const lock = getDeviceCellLock();
    const st = $("field-lock-status");
    if (st) {
      st.textContent = lock
        ? `Locked · ${lock.cell || lock.cellId} (kiosk). Plant map via Change area only.`
        : expertiseCellLabel
          ? `Not locked · current crop ${expertiseCellLabel}. Lock in to skip the plant map next boot.`
          : "Not locked — pick a cell on the plant map, then Lock in.";
    }
    applyKioskChrome();
  }

  function lockDeviceToCurrentCell() {
    const cell =
      (expertiseCellId && layout.cells.find((c) => c.id === expertiseCellId)) ||
      getSelectedCell() ||
      layout.cells.find(
        (c) =>
          String(c.name).toUpperCase() ===
          String(expertiseCellLabel || "").toUpperCase()
      );
    if (!cell) {
      toast("Open a cell crop first, then Lock in");
      return;
    }
    try {
      localStorage.setItem(
        DEVICE_CELL_KEY,
        JSON.stringify({
          cell: cell.name,
          cellId: cell.id,
          kiosk: 1,
        })
      );
    } catch (_) {}
    const u = new URL(window.location.href);
    u.searchParams.set("cell", cell.name);
    u.searchParams.set("cellId", cell.id);
    u.searchParams.set("view", "area");
    u.searchParams.set("kiosk", "1");
    toast(`Locked · ${cell.name}`);
    window.location.assign(u.toString());
  }

  function unlockDeviceCell() {
    try {
      localStorage.removeItem(DEVICE_CELL_KEY);
    } catch (_) {}
    const u = new URL(window.location.href);
    u.searchParams.delete("kiosk");
    toast("Device unlocked");
    window.location.assign(u.toString());
  }

  function jumpAsm55Crop() {
    const u = new URL(window.location.href);
    u.searchParams.set("cell", "ASM55");
    u.searchParams.set("view", "area");
    if (!isSignedIn()) {
      toast("Sign in as Kenzi (0000), then this URL opens the ASM55 crop");
    }
    window.location.assign(u.toString());
  }

  function hardRefreshFloor() {
    const u = new URL(window.location.href);
    u.searchParams.set("_r", String(Date.now()));
    window.location.replace(u.toString());
  }

  function openField() {
    document.body.classList.toggle("field-session-only", !isAdminSession());
    $("admin-modal").classList.add("open");
    const sub = $("admin-subtitle");
    if (sub) sub.textContent = "Phone / field test · LAN URL · lock-in · refresh";
    const title = $("admin-title");
    if (title) title.textContent = isAdminSession() ? "Admin · Floor settings" : "Field · Phone test";
    setAdminTab("phone");
    renderFieldPanel();
  }

  function openAdmin(preferredTab) {
    if (preferredTab === "phone") {
      openField();
      return;
    }
    if (!isAdminSession()) {
      toast("Admin only — sign in as Admin Demo");
      return;
    }
    document.body.classList.remove("field-session-only");
    $("admin-modal").classList.add("open");
    $("plant-name-input").value = layout.plantName || "";
    $("floor-preview").src = floorSrc();
    const sub = $("admin-subtitle");
    if (sub) {
      const meta = getActiveMeta();
      sub.textContent = meta
        ? isRealTest(meta)
          ? "Editing REAL TEST data · Floor · Cells · People · Data"
          : `Editing DEMO · ${meta.label} · Floor · Cells · People · Data`
        : "Floor · Cells · People · Data workspaces";
    }
    setAdminTab(preferredTab || adminTab);
    renderAdminCellList();
    renderDataPanel();
    if ((preferredTab || adminTab) === "people") renderPeoplePanel();
  }

  function closeAdmin() {
    $("admin-modal").classList.remove("open");
    document.body.classList.remove("field-session-only");
  }

  function setAdminTab(tab) {
    if (tab === "cells") adminTab = "cells";
    else if (tab === "people") adminTab = "people";
    else if (tab === "data") adminTab = "data";
    else if (tab === "phone") adminTab = "phone";
    else adminTab = "floor";
    $("tab-phone")?.setAttribute(
      "aria-selected",
      adminTab === "phone" ? "true" : "false"
    );
    $("tab-floor")?.setAttribute(
      "aria-selected",
      adminTab === "floor" ? "true" : "false"
    );
    $("tab-cells")?.setAttribute(
      "aria-selected",
      adminTab === "cells" ? "true" : "false"
    );
    $("tab-people")?.setAttribute(
      "aria-selected",
      adminTab === "people" ? "true" : "false"
    );
    $("tab-data")?.setAttribute(
      "aria-selected",
      adminTab === "data" ? "true" : "false"
    );
    $("panel-phone")?.classList.toggle("active", adminTab === "phone");
    $("panel-floor")?.classList.toggle("active", adminTab === "floor");
    $("panel-cells")?.classList.toggle("active", adminTab === "cells");
    $("panel-people")?.classList.toggle("active", adminTab === "people");
    $("panel-data")?.classList.toggle("active", adminTab === "data");
    if (adminTab === "data") renderDataPanel();
    if (adminTab === "people") renderPeoplePanel();
    if (adminTab === "phone") renderFieldPanel();
  }

  function renderAdminCellList() {
    const list = $("admin-cell-list");
    if (!list) return;
    if (!layout.cells.length) {
      list.innerHTML = `<li class="help" style="border:0;background:transparent">No cells yet. Use <strong>+ New cell on map</strong> or the header Define button.</li>`;
      return;
    }
    list.innerHTML = layout.cells
      .map(
        (c) => {
          const nPts = (c.polygon && c.polygon.length) || 0;
          const nSt = (c.stations && c.stations.length) || 0;
          return `
      <li class="cell-list-item">
        <span class="swatch" style="background:${escapeHtml(c.color || "#3dba7a")}"></span>
        <div class="cell-list-main">
          <span class="name">${escapeHtml(c.name)}</span>
          <span class="cell-list-meta">${nPts} pts · ${nSt} station${nSt === 1 ? "" : "s"}</span>
        </div>
        <div class="row-actions cell-list-actions">
          <button type="button" class="btn btn-primary" data-edit-outline="${escapeHtml(
            c.id
          )}" style="min-height:40px;padding:0.35rem 0.55rem" title="Re-draw this cell on the map">Edit outline</button>
          <button type="button" class="btn btn-ghost" data-rename="${escapeHtml(
            c.id
          )}" style="min-height:40px;padding:0.35rem 0.55rem">Rename</button>
          <button type="button" class="btn btn-danger" data-delete="${escapeHtml(
            c.id
          )}" style="min-height:40px;padding:0.35rem 0.55rem">Delete</button>
        </div>
      </li>`;
        }
      )
      .join("");

    list.querySelectorAll("[data-edit-outline]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-edit-outline");
        closeAdmin();
        beginEditCellOutline(id);
      });
    });

    list.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-delete");
        const cell = layout.cells.find((c) => c.id === id);
        if (!confirm(`Delete cell “${cell ? cell.name : id}” and its outline?`)) return;
        layout.cells = layout.cells.filter((c) => c.id !== id);
        if (editingCellId === id) {
          editingCellId = null;
          setDefineActive(false);
        }
        saveLayout();
        renderCells();
        renderAdminCellList();
        toast("Cell deleted");
      });
    });

    list.querySelectorAll("[data-rename]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-rename");
        const cell = layout.cells.find((c) => c.id === id);
        if (!cell) return;
        const name = prompt("Cell name", cell.name);
        if (name == null) return;
        const trimmed = name.trim();
        if (!trimmed) return;
        cell.name = trimmed;
        saveLayout();
        renderCells();
        renderAdminCellList();
        updateDefineChrome();
        toast("Renamed");
      });
    });
  }

  function onFloorFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      toast("Choose an image file");
      return;
    }
    // soft size guard ~4MB base64
    if (file.size > 4.5 * 1024 * 1024) {
      toast("Image too large — try under ~4MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      layout.floorPlan = { kind: "data", src: String(reader.result) };
      saveLayout();
      renderFloorImage();
      $("floor-preview").src = floorSrc();
      // keep cells — they are percent-based on the image box
      toast("Floor plan updated");
      sizeCanvas();
      renderCells();
    };
    reader.readAsDataURL(file);
  }

  function resetFloorDefault() {
    if (!confirm("Reset floor plan to the default mock layout? Cells stay (percent-based).")) {
      return;
    }
    layout.floorPlan = { kind: "url", src: DEFAULT_FLOOR };
    saveLayout();
    renderFloorImage();
    $("floor-preview").src = floorSrc();
    sizeCanvas();
    renderCells();
    toast("Default floor plan restored");
  }

  function clearAllCells() {
    if (!layout.cells.length) return;
    if (!confirm("Delete ALL cell outlines?")) return;
    layout.cells = [];
    saveLayout();
    renderCells();
    renderAdminCellList();
    toast("All cells cleared");
  }

  // ── wire UI ──────────────────────────────────────────────
  function wire() {
    wirePlantFactListener();
    $("btn-login-confirm")?.addEventListener("click", () => signInWithPin());
    $("login-pin")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") signInWithPin();
    });
    $("btn-guest-operator")?.addEventListener("click", () =>
      signInGuestOperator()
    );
    $("btn-sign-out")?.addEventListener("click", () => {
      closeHeaderDrawer();
      signOut();
    });
    $("btn-menu")?.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleHeaderDrawer();
    });
    $("header-drawer")?.addEventListener("click", (e) => {
      const t = e.target;
      if (t && t.closest && t.closest("button")) closeHeaderDrawer();
    });
    document.addEventListener("click", (e) => {
      if (!headerDrawerCompact()) return;
      const drawer = $("header-drawer");
      const menu = $("btn-menu");
      if (!drawer || drawer.hidden) return;
      if (drawer.contains(e.target) || menu?.contains(e.target)) return;
      closeHeaderDrawer();
    });
    window.addEventListener("resize", () => syncHeaderDrawerMode());
    $("btn-change-area")?.addEventListener("click", () => openChangeAreaPicker());
    $("btn-open-stations")?.addEventListener("click", () => enterStationMap());
    $("btn-area-dir-plant")?.addEventListener("click", () => {
      exitAreaZoomToPlant();
      toast("Plant map · lock kept");
    });
    $("btn-area-dir-change")?.addEventListener("click", () => openChangeAreaPicker());
    $("btn-area-dir-edit")?.addEventListener("click", () => {
      const cell = resolveToolCell(null);
      if (!canEditOutlines()) {
        toast("Sign in as TMO or Admin to edit outlines");
        return;
      }
      if (cell) beginEditCellOutline(cell.id);
      else beginPickCellToEdit();
    });
    $("btn-area-dir-stations")?.addEventListener("click", () => enterStationMap());
    $("btn-station-page-back")?.addEventListener("click", () => {
      const cell = resolveToolCell(null);
      if (cell) enterCropStations(cell);
    });
    $("btn-station-page-area")?.addEventListener("click", () => {
      const cell = resolveToolCell(null);
      if (cell) {
        mapDepth = "zoom";
        enterAreaZoom(cell);
      }
    });
    $("btn-back-area-map")?.addEventListener("click", () => {
      if (mapDepth === "stations") {
        exitStationMap();
        toast("Area directory · lock kept");
      } else if (mapDepth === "zoom") {
        exitAreaZoomToPlant();
        toast("Plant map · lock kept");
      }
    });
    // O2: chips are re-bound in renderMapLayerChrome; ensure load once
    loadActiveMapLayer();
    $("session-chip")?.addEventListener("click", () => {
      if (!session) return;
      if (!hasAllCellsAccess() && (session.assignedCellLabels || []).length) {
        // TMO/op: session chip opens change-area picker
        openChangeAreaPicker();
        return;
      }
      const cells =
        session.allCells || session.role === "admin"
          ? "all cells"
          : (session.assignedCellLabels || []).join(", ") || "none";
      const area = expertiseCellLabel
        ? ` · locked ${expertiseCellLabel}`
        : "";
      toast(`${session.displayName} · ${session.role} · ${cells}${area}`);
    });
    $("btn-field")?.addEventListener("click", () => openField());
    $("btn-login-open-field")?.addEventListener("click", () => openField());
    $("btn-login-copy-lan")?.addEventListener("click", async () => {
      const url = await resolvePhoneUrl();
      toast((await copyText(url)) ? "Phone URL copied" : url);
    });
    $("btn-field-copy")?.addEventListener("click", async () => {
      const url = await resolvePhoneUrl();
      toast((await copyText(url)) ? "Phone URL copied" : url);
    });
    $("btn-field-refresh")?.addEventListener("click", () => hardRefreshFloor());
    $("btn-field-lock")?.addEventListener("click", () => lockDeviceToCurrentCell());
    $("btn-field-unlock")?.addEventListener("click", () => unlockDeviceCell());
    $("btn-field-asm55")?.addEventListener("click", () => jumpAsm55Crop());
    $("btn-field-reset-demo")?.addEventListener("click", () => resetActiveDemo());
    $("btn-field-sign-out")?.addEventListener("click", () => {
      closeAdmin();
      signOut();
    });
    $("btn-admin").addEventListener("click", () => openAdmin());
    $("btn-close-admin").addEventListener("click", closeAdmin);
    $("admin-modal").addEventListener("click", (e) => {
      if (e.target === $("admin-modal")) closeAdmin();
    });
    $("workspace-badge")?.addEventListener("click", () => openAdmin("data"));

    $("tab-phone")?.addEventListener("click", () => setAdminTab("phone"));
    $("tab-floor").addEventListener("click", () => setAdminTab("floor"));
    $("tab-cells").addEventListener("click", () => setAdminTab("cells"));
    $("tab-people")?.addEventListener("click", () => setAdminTab("people"));
    $("tab-data")?.addEventListener("click", () => setAdminTab("data"));

    // Auth D: People panel
    $("btn-people-add")?.addEventListener("click", () => openPeopleEditor(null));
    $("btn-people-seed-demo")?.addEventListener("click", () =>
      seedDemoRosterFromAdmin()
    );
    $("btn-people-save")?.addEventListener("click", () => savePeopleEditor());
    $("btn-people-cancel")?.addEventListener("click", () => closePeopleEditor());
    $("btn-people-delete")?.addEventListener("click", () => deletePeopleEditor());
    $("people-all-cells")?.addEventListener("change", (e) => {
      const fs = $("people-cells-fieldset");
      if (fs) fs.hidden = !!e.target.checked;
    });

    // Auth E: notifications
    $("btn-notif")?.addEventListener("click", () => {
      const drawer = $("notif-drawer");
      if (drawer && !drawer.hidden) closeNotifDrawer();
      else openNotifDrawer();
    });
    $("btn-close-notif")?.addEventListener("click", () => closeNotifDrawer());
    $("btn-notif-mark-all")?.addEventListener("click", () => markAllNotifsRead());
    $("btn-notif-clear")?.addEventListener("click", () => clearAllNotifs());
    $("btn-notif-seed-demo")?.addEventListener("click", () =>
      seedDemoNotifications()
    );
    $("notif-drawer")?.addEventListener("click", (e) => {
      if (e.target === $("notif-drawer")) closeNotifDrawer();
    });

    function afterWorkspaceSwitch() {
      renderDataPanel();
      if ($("plant-name-input"))
        $("plant-name-input").value = layout.plantName || "";
      if ($("floor-preview")) $("floor-preview").src = floorSrc();
      renderAdminCellList();
    }
    $("workspace-select")?.addEventListener("change", (e) => {
      switchWorkspace(e.target.value);
      afterWorkspaceSwitch();
    });
    $("ws-quick-select")?.addEventListener("change", (e) => {
      switchWorkspace(e.target.value);
      afterWorkspaceSwitch();
      closeHeaderDrawer();
    });
    $("demo-rack")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ws-id]");
      if (!btn) return;
      switchWorkspace(btn.getAttribute("data-ws-id"));
      afterWorkspaceSwitch();
    });
    $("btn-ws-restore-export")?.addEventListener("click", () => {
      restoreLastExport();
      afterWorkspaceSwitch();
    });

    $("btn-ws-new-demo")?.addEventListener("click", () => {
      const label = prompt(
        "New demo name",
        `Demo ${registry.workspaces.filter((w) => w.kind === "demo").length + 1}`
      );
      if (label == null) return;
      const trimmed = label.trim();
      if (!trimmed) return;
      const useGolden = confirm(
        "Load golden path ASM05 into this new demo?\n\nOK = golden path · Cancel = empty demo map"
      );
      createNewDemo(trimmed, { golden: useGolden });
      toast(useGolden ? `Demo “${trimmed}” + golden path` : `Empty demo “${trimmed}”`);
      renderDataPanel();
      if ($("plant-name-input"))
        $("plant-name-input").value = layout.plantName || "";
      if ($("floor-preview")) $("floor-preview").src = floorSrc();
      renderAdminCellList();
    });

    $("btn-ws-duplicate")?.addEventListener("click", () => {
      duplicateCurrentWorkspace();
      if ($("plant-name-input"))
        $("plant-name-input").value = layout.plantName || "";
      if ($("floor-preview")) $("floor-preview").src = floorSrc();
      renderAdminCellList();
    });
    $("btn-ws-rename")?.addEventListener("click", renameActiveWorkspace);
    $("btn-ws-delete")?.addEventListener("click", deleteActiveDemo);
    $("btn-ws-load-golden")?.addEventListener("click", () => {
      const cell = seedGoldenPathPilot({ force: true });
      if (!cell) return;
      renderFloorImage();
      renderCells();
      renderDataPanel();
      renderAdminCellList();
      if ($("plant-name-input"))
        $("plant-name-input").value = layout.plantName || "";
      toast("Golden path loaded into current workspace");
      closeAdmin();
      enterAreaZoom(cell);
    });
    $("btn-ws-reset-demo")?.addEventListener("click", () => {
      resetActiveDemo();
      if ($("plant-name-input"))
        $("plant-name-input").value = layout.plantName || "";
      if ($("floor-preview")) $("floor-preview").src = floorSrc();
      renderAdminCellList();
    });
    $("pref-open-new-tab")?.addEventListener("change", (e) => {
      setPreferNewTabOpen(!!e.target.checked);
      toast(
        e.target.checked
          ? "Tools open in new tab (desk mode)"
          : "Tools open same tab (floor / default)"
      );
    });
    $("btn-ws-export")?.addEventListener("click", exportActiveWorkspace);
    $("ws-import-file")?.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) importWorkspaceFile(file);
      e.target.value = "";
      if ($("plant-name-input"))
        $("plant-name-input").value = layout.plantName || "";
      if ($("floor-preview")) $("floor-preview").src = floorSrc();
      renderAdminCellList();
    });

    $("plant-name-input").addEventListener("change", () => {
      layout.plantName = $("plant-name-input").value.trim() || "Plant Floor";
      saveLayout();
      renderFloorImage();
      toast("Plant name saved");
    });

    $("floor-file").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) onFloorFile(file);
      e.target.value = "";
    });

    $("btn-reset-floor").addEventListener("click", resetFloorDefault);
    $("btn-clear-cells").addEventListener("click", clearAllCells);
    $("btn-start-define-from-admin").addEventListener("click", () => {
      closeAdmin();
      editingCellId = null;
      pickCellToEdit = false;
      setDefineActive(true);
      toast("Draw a new cell outline (or tap an existing cell to edit it)");
    });
    $("btn-edit-outlines-from-admin")?.addEventListener("click", () => {
      closeAdmin();
      beginPickCellToEdit();
    });

    $("btn-define-cells").addEventListener("click", () => {
      if (!canEditOutlines()) {
        toast("Sign in as TMO, WTL, Tech, or Admin to edit outlines");
        return;
      }
      if (defineActive) {
        setDefineActive(false);
      } else if (sessionRoleId() === "tech") {
        beginPickCellToEdit();
        toast("Tech: tap an approved cell to edit");
      } else {
        pickCellToEdit = false;
        editingCellId = null;
        setDefineActive(true);
        if (layout.cells.length) {
          toast("TMO draft / WTL approve · tap a cell to edit");
        }
      }
    });
    $("btn-wtl-approve")?.addEventListener("click", () => {
      const cell =
        getEditingCell() ||
        getSelectedCell() ||
        layout.cells.find((c) => outlineStatusOf(c) === "draft");
      approveOutlineCell(cell);
    });
    $("btn-report-bug")?.addEventListener("click", () => openBugModal());
    $("btn-bug-cancel")?.addEventListener("click", () => closeBugModal());
    $("btn-bug-submit")?.addEventListener("click", () => submitBugReport());
    $("mode-trace").addEventListener("click", () => setDefineMode("trace"));
    $("mode-dots").addEventListener("click", () => setDefineMode("dots"));
    $("btn-close-shape").addEventListener("click", solidifyDraft);
    $("btn-undo-point").addEventListener("click", undoPoint);
    $("btn-cancel-draft").addEventListener("click", cancelDraft);
    $("btn-restore-outline")?.addEventListener("click", restoreEditingDraft);
    $("btn-edit-corners")?.addEventListener("click", convertDraftToDots);
    $("nudge-left")?.addEventListener("click", () => nudgeSelectedVertex(-0.6, 0));
    $("nudge-right")?.addEventListener("click", () => nudgeSelectedVertex(0.6, 0));
    $("nudge-up")?.addEventListener("click", () => nudgeSelectedVertex(0, -0.6));
    $("nudge-down")?.addEventListener("click", () => nudgeSelectedVertex(0, 0.6));
    $("btn-delete-vertex")?.addEventListener("click", deleteSelectedVertex);
    $("btn-exit-define").addEventListener("click", () => setDefineActive(false));

    // Re-pin when Approve label / dock height changes
    if (typeof ResizeObserver !== "undefined" && $("define-dock")) {
      new ResizeObserver(() => {
        if (defineActive) pinDefineDock();
      }).observe($("define-dock"));
    }

    const canvas = $("draw-layer");
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);

    $("btn-back").addEventListener("click", () => navigateBack());

    $("btn-add-station")?.addEventListener("click", () => addStationToSelected());
    $("btn-staff-done")?.addEventListener("click", () => {
      if (selectedCellId) openCell(selectedCellId);
      else showView("map");
    });
    $("btn-seed-asm05")?.addEventListener("click", () => {
      const action = $("btn-seed-asm05").dataset.action || "seed-golden";
      if (action === "open-data") {
        openAdmin("data");
        return;
      }
      const cell = seedGoldenPathPilot({ force: !layout.cells.length });
      if (!cell) return;
      renderFloorImage();
      renderCells();
      toast("ASM05 + ASM55 ready — tap a cell to zoom the directory");
      enterAreaZoom(cell);
    });

    $("btn-confirm-name").addEventListener("click", commitNamedCell);
    $("btn-cancel-name").addEventListener("click", () => {
      closeNamePrompt();
      draftPoints = [];
      clearDraftCanvas();
      updateDraftButtons();
    });
    $("cell-name-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter") commitNamedCell();
      if (e.key === "Escape") $("btn-cancel-name").click();
    });

    $("floor-img").addEventListener("load", () => {
      sizeCanvas();
      renderCells();
      if (navView === "area") {
        const ac = resolveToolCell(null);
        if (ac) renderAreaDirectory(ac);
      }
    });

    window.addEventListener("resize", () => {
      if (defineActive) pinDefineDock();
      sizeCanvas();
      if (navView === "area") {
        const zc = resolveToolCell(null);
        if (zc) renderAreaDirectory(zc);
      }
    });
    window.addEventListener("scroll", () => {
      if (defineActive) pinDefineDock();
    }, { passive: true });
    // If the map scroller scrolls, keep dock pinned under header (fixed already covers this)
    $("map-scroller").addEventListener(
      "scroll",
      () => {
        if (defineActive) pinDefineDock();
      },
      { passive: true }
    );

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if ($("name-prompt").classList.contains("open")) {
          $("btn-cancel-name").click();
        } else if ($("admin-modal").classList.contains("open")) {
          closeAdmin();
        } else if (defineActive) {
          setDefineActive(false);
        } else if ($("view-hub").classList.contains("active")) {
          showView("map");
        }
      }
    });
  }

  /**
   * OpsHome / deep-link restore: cell place lock + optional map layer + station depth.
   * Query: ?cell=&cellId=&layer=&view=hub|map|stations
   */
  function getDeviceCellLock() {
    try {
      const raw = localStorage.getItem(DEVICE_CELL_KEY);
      if (!raw) return null;
      const o = JSON.parse(raw);
      if (!o || (!o.cell && !o.cellId)) return null;
      return o;
    } catch (_) {
      return null;
    }
  }

  function isKioskMode() {
    try {
      if (new URLSearchParams(window.location.search || "").get("kiosk") === "1") {
        return true;
      }
    } catch (_) {}
    const lock = getDeviceCellLock();
    return !!(lock && lock.kiosk);
  }

  function applyKioskChrome() {
    document.body.classList.toggle("kiosk-device", isKioskMode());
  }

  function applyUrlCellDeepLink() {
    try {
      const params = new URLSearchParams(window.location.search || "");
      const device = getDeviceCellLock();
      if (device && !params.get("cell") && !params.get("cellId")) {
        if (device.cell) params.set("cell", device.cell);
        if (device.cellId) params.set("cellId", device.cellId);
        if (!params.get("view")) params.set("view", "area");
      }
      // O4: rehydrate map layer before opening hub (paint lens independent of place)
      const layerParam = params.get("layer") || params.get("mapLayer");
      if (layerParam) {
        const entry = getMapLayerEntry(layerParam);
        if (entry && entry.enabled) {
          saveActiveMapLayer(entry.id);
        }
      }

      const cellName = params.get("cell") || params.get("areaLabel");
      const cellId = params.get("cellId");
      const view = (params.get("view") || "area").toLowerCase();
      let cell = null;
      if (cellId) cell = layout.cells.find((c) => c.id === cellId);
      if (!cell && cellName) {
        cell = layout.cells.find(
          (c) => String(c.name).toUpperCase() === String(cellName).toUpperCase()
        );
      }
      if (cell) {
        if (!canAccessCell(cell)) {
          toast(`Deep link ${cell.name} is outside your assignment`);
          return false;
        }
        // M2: OpsHome can restore station map + layer
        if (view === "station") {
          const stKey = params.get("station") || params.get("stationId");
          setExpertiseLock(cell);
          selectedCellId = cell.id;
          if (stKey && findDirectoryStation(cell, stKey)) {
            enterStationPage(cell, stKey);
            return true;
          }
          enterCropStations(cell);
          return true;
        }
        if (view === "stations") {
          enterCropStations(cell);
          return true;
        }
        // view=map = plant overview with lock (walk the floor)
        if (view === "map") {
          setExpertiseLock(cell);
          selectedCellId = cell.id;
          mapDepth = "area";
          clearAreaZoom();
          showView("map");
          renderMapAreaTray();
          return true;
        }
        if (view === "hub") {
          mapDepth = "area";
          openCell(cell.id);
          return true;
        }
        // view=area | zoom | default — zoomed cell directory
        enterAreaZoom(cell);
        return true;
      }
      // Layer-only deep link (no cell) — still applied above
      if (layerParam) {
        refreshActiveMapLayerFeed();
      }
    } catch (_) {}
    return false;
  }

  function openBugModal() {
    const modal = $("bug-modal");
    if (modal) modal.classList.add("open");
    const msg = $("bug-message");
    if (msg) msg.focus();
  }

  function closeBugModal() {
    $("bug-modal")?.classList.remove("open");
  }

  async function submitBugReport() {
    const message = ($("bug-message")?.value || "").trim();
    if (message.length < 5) {
      toast("Describe the bug in a few words");
      return;
    }
    const payload = {
      schema: "AppBugReport.v1",
      appId: "opshub-floor",
      kind: ($("bug-kind")?.value || "bug"),
      title: message.slice(0, 80),
      message,
      clientId: uid("bug"),
      createdAt: new Date().toISOString(),
      diagnostics: {
        appVersion: OPSHUB_VERSION,
        appName: "OpsHub Floor",
        versionKind: OPSHUB_VERSION_KIND,
        href: String(window.location.href || ""),
        userAgent: navigator.userAgent,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        workspaceId: registry?.activeId || null,
        role: session?.role || null,
      },
    };
    let ingested = false;
    try {
      const res = await fetch(APPHUB_INGEST_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      ingested = res.ok;
    } catch (_) {
      ingested = false;
    }
    closeBugModal();
    if (ingested) {
      toast("Bug saved in AppHub — opening ledger");
      window.location.assign(APPHUB_BUGS_URL);
      return;
    }
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      toast("AppHub not up — payload copied. Start AppHub.command then paste ingest.");
    } catch (_) {
      toast("AppHub not up. Start Open AppHub.command (:8767) and report again.");
    }
  }

  async function init() {
    ensureRegistry();
    loadRoster();
    loadSession();
    layout = loadLayoutForActive();
    loadPlaceTreesForWorkspace(registry.activeId);
    consumeIncomingPlaceTree();
    layout.cells.forEach(ensureCellStations);
    // Slot A / golden only — do not auto-fill empty tester slots B–D
    if (isDemo() && !layout.cells.length) {
      const meta = getActiveMeta();
      if (
        meta &&
        (meta.slot === "A" || meta.scenarioId === "golden-path-asm05")
      ) {
        seedGoldenPathPilot({ force: true });
      }
    }
    applyStdworkBagToLayout();
    await loadTools();
    // Always ensure staffing tool exists even if tools.json old cache
    if (!tools.some((t) => t.id === "staffing")) {
      tools.unshift({
        id: "staffing",
        displayName: "OpsMap · Staff",
        oneLiner: "Demand → ops needed → place operators",
        href: "internal:staffing",
        status: "active",
        icon: "👥",
        goldenPath: 2,
      });
    }
    wire();
    applyKioskChrome();
    renderFieldPanel();
    loadActiveMapLayer();
    updateWorkspaceChrome();
    updateSessionChrome();
    renderMapLayerChrome();
    renderFloorImage();
    setDefineMode("trace");
    setDefineActive(false);
    if (!isSignedIn()) {
      showView("login");
      renderLoginList();
    } else {
      // Session restore: URL cell locks expertise; else force area pick for TMO/op
      routeAfterAuth({ autoLast: false });
    }
    requestAnimationFrame(() => sizeCanvas());
    const dirStage = $("area-dir-stage");
    if (dirStage && typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => {
        if (navView !== "area") return;
        const cell = resolveToolCell(null);
        if (cell) paintAreaDirectoryMap(cell);
      });
      ro.observe(dirStage);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

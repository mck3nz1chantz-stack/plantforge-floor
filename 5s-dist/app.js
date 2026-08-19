(() => {
  const STORE = "fives_floor_log_v1";

  function rewriteLoopbackHost(url) {
    try {
      const u = new URL(url, location.href);
      const loop =
        u.hostname === "127.0.0.1" ||
        u.hostname === "localhost" ||
        u.hostname === "0.0.0.0";
      const here = location.hostname;
      const share =
        location.port === "8780" ||
        here.endsWith("trycloudflare.com") ||
        here.endsWith("loca.lt") ||
        here.includes("ngrok");
      if (share && loop && (u.port === "8770" || u.port === "8780" || u.port === "")) {
        const out = new URL(location.origin);
        out.pathname = "/";
        out.search = u.search;
        out.hash = u.hash;
        return out.toString();
      }
      if (loop && here && here !== "127.0.0.1" && here !== "localhost") {
        u.hostname = here;
      }
      return u.toString();
    } catch {
      return url;
    }
  }

  function readContext() {
    const p = new URLSearchParams(location.search);
    let bag = null;
    try {
      bag = JSON.parse(sessionStorage.getItem("plantforge.context.v1") || "null");
    } catch {
      bag = null;
    }
    const cell =
      p.get("cell") ||
      p.get("areaLabel") ||
      bag?.labels?.cell ||
      bag?.labels?.area ||
      "";
    const station = p.get("stationLabel") || p.get("station") || bag?.labels?.station || "";
    const returnUrl = p.get("returnUrl") || bag?.returnUrl || "";
    const fromOps =
      p.get("source") === "opshub" || !!returnUrl || !!(bag && bag.source === "opshub");
    return {
      cell,
      station,
      role: p.get("sessionRole") || p.get("role") || bag?.roleHint || "",
      userName: p.get("userName") || bag?.labels?.userName || "",
      start: p.get("start") || "",
      fromOps,
      returnUrl: returnUrl ? rewriteLoopbackHost(returnUrl) : "",
    };
  }

  const ctx = readContext();
  const place = [ctx.cell, ctx.station].filter(Boolean).join(" · ") || "No place lock";
  document.getElementById("place").textContent = place;

  function goHome(href) {
    location.assign(href);
  }
  const home = document.getElementById("opshome");
  if (ctx.fromOps) {
    const href =
      ctx.returnUrl ||
      rewriteLoopbackHost(
        `http://127.0.0.1:8770/${ctx.cell ? `?cell=${encodeURIComponent(ctx.cell)}&view=area` : ""}`
      );
    home.hidden = false;
    home.href = href;
    home.textContent = ctx.cell ? `OpsHome · ${ctx.cell}` : "OpsHome";
    home.addEventListener("click", (e) => {
      e.preventDefault();
      goHome(href);
    });
    const back = document.getElementById("nav-back");
    if (back) {
      back.hidden = false;
      back.addEventListener("click", () => goHome(href));
    }
    const chip = document.getElementById("cell-chip");
    if (chip && ctx.cell) {
      chip.hidden = false;
      chip.textContent = ctx.cell;
    }
    const roleChip = document.getElementById("role-chip");
    if (roleChip && (ctx.role || ctx.userName)) {
      roleChip.hidden = false;
      const r = String(ctx.role || "").toUpperCase();
      roleChip.textContent = [r, ctx.userName].filter(Boolean).join(" · ");
    }
    mountFloorApps("5s-anchor", href);
  }

  function mountFloorApps(selfId, homeHref) {
    const btn = document.getElementById("apps-btn");
    const panel = document.getElementById("floor-app-dir");
    if (!btn || !panel) return;
    btn.hidden = false;
    const apps = [
      { id: "timetrack", label: "TimeTrack", port: "8771", path: "/TimeTrackv4.html" },
      { id: "5s-anchor", label: "5S Anchor", port: "5175", path: "/" },
      { id: "moms-app", label: "M.O.M.'s App", port: "5176", path: "/" },
      { id: "ftq-app", label: "FTQ", port: "5177", path: "/" },
    ];
    function hrefFor(app) {
      try {
        const u = new URL(location.origin);
        u.hostname = location.hostname;
        u.port = app.port;
        u.pathname = app.path;
        u.search = location.search;
        u.searchParams.set("source", "opshub");
        if (homeHref) u.searchParams.set("returnUrl", homeHref);
        return u.toString();
      } catch {
        return "#";
      }
    }
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!panel.hidden) {
        panel.hidden = true;
        btn.setAttribute("aria-expanded", "false");
        return;
      }
      const items = [];
      if (homeHref) items.push(`<a role="menuitem" href="${homeHref}">OpsHome · directory</a>`);
      apps.forEach((a) => {
        if (a.id === selfId) return;
        items.push(`<a role="menuitem" href="${hrefFor(a)}">${a.label}</a>`);
      });
      panel.innerHTML = items.join("");
      panel.hidden = false;
      btn.setAttribute("aria-expanded", "true");
    });
    document.addEventListener("click", () => {
      panel.hidden = true;
      btn.setAttribute("aria-expanded", "false");
    });
  }

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }
  function save(rows) {
    localStorage.setItem(STORE, JSON.stringify(rows));
  }

  let rows = load();
  const logEl = document.getElementById("log");
  const status = document.getElementById("status");

  function render() {
    logEl.innerHTML = rows
      .slice()
      .reverse()
      .slice(0, 20)
      .map(
        (r) =>
          `<li>${r.kind} · ${r.place} · ${new Date(r.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</li>`
      )
      .join("") || "<li>No 5S events yet on this device.</li>";
  }

  function add(kind) {
    const row = { kind, place, at: new Date().toISOString(), cell: ctx.cell, station: ctx.station };
    rows.push(row);
    save(rows);
    status.textContent = `${kind} recorded at ${place}.`;
    try {
      localStorage.setItem(
        "opshub_pulse_fives_v1",
        JSON.stringify({ at: row.at, cell: ctx.cell, station: ctx.station, kind })
      );
    } catch {
      /* ignore */
    }
    render();
  }

  document.getElementById("btn-audit").addEventListener("click", () => add("audit"));
  document.getElementById("btn-redtag").addEventListener("click", () => add("red-tag"));
  if (ctx.start === "redtag") add("red-tag");
  if (ctx.start === "audit") status.textContent = "Audit ready — tap Start audit.";
  render();
})();

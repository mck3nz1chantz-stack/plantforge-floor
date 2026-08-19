(() => {
  const STORE = "ftq_events_v1";
  const CODES = ["scratch", "dent", "flash", "wrong-part", "other"];
  const TRIP = 3;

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

  function readLaunch() {
    const p = new URLSearchParams(location.search);
    let bag = null;
    try {
      bag = JSON.parse(sessionStorage.getItem("plantforge.context.v1") || "null");
    } catch {
      bag = null;
    }
    const cellName =
      p.get("cell") || p.get("areaLabel") || bag?.labels?.cell || "ASM05";
    const cellId = p.get("cellId") || bag?.hierarchy?.cellId || "cell-asm05";
    const returnUrl = p.get("returnUrl") || bag?.returnUrl || "";
    const fromOps =
      p.get("source") === "opshub" || !!returnUrl || !!(bag && bag.source === "opshub");
    return {
      cellName,
      cellId,
      stationId: p.get("station") || bag?.hierarchy?.stationId || "",
      stationLabel: p.get("stationLabel") || bag?.labels?.station || "",
      role: p.get("sessionRole") || p.get("role") || bag?.roleHint || "",
      userName: p.get("userName") || "",
      fromOps,
      returnUrl: returnUrl ? rewriteLoopbackHost(returnUrl) : "",
    };
  }

  const launch = readLaunch();
  const STATIONS = [
    { id: "st-vista", name: "Vista" },
    { id: "st-open-supports", name: "Open Supports" },
    { id: "st-eames", name: "Eames" },
    { id: "st-misc", name: "Misc" },
    { id: "st-1", name: "St.1" },
    { id: "st-2", name: "St.2" },
  ];
  const PLACE = {
    shop: "shop-171st",
    area: "area-assembly",
    cell: launch.cellId,
    cellName: launch.cellName,
  };

  const $ = (id) => document.getElementById(id);
  const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }
  function save(events) {
    localStorage.setItem(STORE, JSON.stringify(events));
  }

  let stationId = STATIONS[0].id;
  let events = load();

  function stationName(id) {
    return STATIONS.find((s) => s.id === id)?.name || id;
  }

  function todayAt(st, code) {
    const day = dayKey();
    return events.filter(
      (e) => e.shiftKey === day && e.stationId === st && (!code || e.code === code)
    );
  }

  function momUrl(code) {
    const q = new URLSearchParams({
      view: "report",
      cell: PLACE.cell,
      station: stationId,
      code,
      source: "ftq",
      count: String(todayAt(stationId, code).length),
    });
    if (launch.returnUrl) q.set("returnUrl", launch.returnUrl);
    q.set("source", "opshub");
    return rewriteLoopbackHost(`http://127.0.0.1:5176/?${q}`);
  }
  function fiveSUrl(code) {
    const q = new URLSearchParams({
      start: "redtag",
      area: PLACE.area,
      cell: PLACE.cellName,
      station: stationId,
      code,
      source: "opshub",
    });
    if (launch.returnUrl) q.set("returnUrl", launch.returnUrl);
    return rewriteLoopbackHost(`http://127.0.0.1:5175/?${q}`);
  }

  function renderStations() {
    const box = $("stations");
    box.innerHTML = "";
    STATIONS.forEach((s) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = s.name;
      b.setAttribute("aria-pressed", s.id === stationId ? "true" : "false");
      b.addEventListener("click", () => {
        stationId = s.id;
        render();
      });
      box.appendChild(b);
    });
  }

  function renderCodes() {
    const box = $("codes");
    box.innerHTML = "";
    CODES.forEach((code) => {
      const n = todayAt(stationId, code).length;
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = n ? `${code} · ${n}` : code;
      b.addEventListener("click", () => log(code));
      box.appendChild(b);
    });
  }

  function renderToday() {
    const ul = $("today");
    ul.innerHTML = "";
    const rows = todayAt(stationId).slice().reverse();
    if (!rows.length) {
      const li = document.createElement("li");
      li.textContent = "No defects at this station today.";
      ul.appendChild(li);
      return;
    }
    rows.forEach((e) => {
      const li = document.createElement("li");
      li.innerHTML = `<span>${e.code}${e.note ? " — " + e.note : ""}</span><span>${new Date(e.when).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>`;
      ul.appendChild(li);
    });
  }

  function renderTrip() {
    const trip = $("trip");
    const hit = CODES.find((c) => todayAt(stationId, c).length >= TRIP);
    if (!hit) {
      trip.hidden = true;
      return;
    }
    trip.hidden = false;
    const n = todayAt(stationId, hit).length;
    $("trip-copy").textContent = `${n}× ${hit} at ${stationName(stationId)} today (≥${TRIP}). Open MOM so TMO does not retype place.`;
    $("to-mom").href = momUrl(hit);
    $("to-5s").href = fiveSUrl(hit);
  }

  function render() {
    $("place").textContent = `${PLACE.cellName} · ${stationName(stationId)}`;
    renderStations();
    renderCodes();
    renderToday();
    renderTrip();
  }

  function log(code) {
    const ev = {
      id: crypto.randomUUID(),
      when: new Date().toISOString(),
      plantId: PLACE.shop,
      cellId: PLACE.cell,
      stationId,
      code,
      count: 1,
      note: $("note").value.trim(),
      shiftKey: dayKey(),
      role: $("role").value,
    };
    events.push(ev);
    save(events);
    $("note").value = "";
    $("status").textContent = `Logged ${code} at ${stationName(stationId)}.`;
    try {
      localStorage.setItem(
        "opshub_pulse_quality_ftq_v1",
        JSON.stringify({ at: ev.when, cellId: PLACE.cell, stationId, code })
      );
    } catch {
      /* ignore */
    }
    render();
  }

  const want = launch.stationId || launch.stationLabel;
  if (want) {
    const hit = STATIONS.find(
      (s) => s.id === want || s.name.toLowerCase() === String(want).toLowerCase()
    );
    if (hit) stationId = hit.id;
  }
  if (launch.role) {
    const roleEl = $("role");
    if (roleEl && [...roleEl.options].some((o) => o.value === launch.role)) {
      roleEl.value = launch.role;
    }
  }
  const home = $("opshome");
  if (home && launch.fromOps) {
    const href =
      launch.returnUrl ||
      rewriteLoopbackHost(
        `http://127.0.0.1:8770/?cell=${encodeURIComponent(PLACE.cellName)}&view=area`
      );
    function goHome() {
      location.assign(href);
    }
    home.hidden = false;
    home.href = href;
    home.textContent = `OpsHome · ${PLACE.cellName}`;
    home.addEventListener("click", (e) => {
      e.preventDefault();
      goHome();
    });
    const back = $("nav-back");
    if (back) {
      back.hidden = false;
      back.addEventListener("click", goHome);
    }
    const chip = $("cell-chip");
    if (chip && PLACE.cellName) {
      chip.hidden = false;
      chip.textContent = PLACE.cellName;
    }
    const roleChip = $("role-chip");
    if (roleChip && (launch.role || launch.userName)) {
      roleChip.hidden = false;
      const r = String(launch.role || "").toUpperCase();
      roleChip.textContent = [r, launch.userName].filter(Boolean).join(" · ");
    }
    const roleLabel = document.querySelector("header .role");
    if (roleLabel) roleLabel.hidden = true;
    mountFloorApps("ftq-app", href);
  }

  function mountFloorApps(selfId, homeHref) {
    const btn = $("apps-btn");
    const panel = $("floor-app-dir");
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

  render();
})();

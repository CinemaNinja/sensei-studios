/* Shared catalog and the where-to-buy sheet.
   Paths come from config.js so the folder can move onto another domain. */
(function () {
  const cfg = window.MILWAUKEE_CONFIG || {};
  const data = window.MILWAUKEE || { rooms: [] };
  const rooms = data.rooms || [];

  function assetBase() {
    if (cfg.assetBase) return cfg.assetBase.endsWith("/") ? cfg.assetBase : cfg.assetBase + "/";
    const script = document.querySelector("script[src*='shop.js']");
    if (!script) return "./";
    return script.src.replace(/shop\.js.*$/, "");
  }

  function shopHref(href) {
    if (!href || !cfg.shopOrigin) return href || "";
    try {
      const url = new URL(href, cfg.shopOrigin);
      return cfg.shopOrigin.replace(/\/$/, "") + url.pathname + url.search;
    } catch (err) {
      return href;
    }
  }

  const base = assetBase();
  const bySku = new Map();
  rooms.forEach((room) => {
    if (room.groupOrder == null) room.groupOrder = 0;
    if (!room.groupId) {
      room.groupId = (room.group || "catalog").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    }
    room.items.forEach((item) => {
      item.room = room.id;
      item.roomLabel = room.label;
      item.group = room.group;
      item.href = shopHref(item.href);
      item.src = base + "images/" + item.sku + ".webp?v=1";
      item.thumb = base + "images/sm/" + item.sku + ".webp?v=1";
      item.tiny = base + "images/xs/" + item.sku + ".webp?v=1";
      bySku.set(item.sku, item);
    });
  });
  const departments = (data.departments && data.departments.length) ? data.departments.slice() : [];
  if (!departments.length) {
    rooms.forEach((room) => {
      if (!departments.some((dept) => dept.id === room.groupId)) {
        departments.push({ id: room.groupId, label: room.group || room.label, order: room.groupOrder });
      }
    });
  }

  document.querySelectorAll(".logo").forEach((node) => {
    if (node.querySelector("img")) {
      node.setAttribute("aria-label", cfg.brand || "Milwaukee");
      return;
    }
    if (cfg.brand) node.textContent = cfg.brand;
  });
  document.querySelectorAll(".concept").forEach((node) => {
    if (cfg.showCredit === false) {
      node.remove();
      return;
    }
    if (cfg.creditHref) node.href = cfg.creditHref;
    if (cfg.creditLabel) node.textContent = cfg.creditLabel;
  });

  const view = document.body.dataset.view || "canvas";
  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === view) link.setAttribute("aria-current", "page");
  });

  function money() {
    return "";
  }

  function renderChips(onPick, startId, onHover) {
    const host = document.getElementById("chips");
    if (!host) return null;
    let menu = host.querySelector(".menu");
    if (!menu) {
      menu = document.createElement("div");
      menu.className = "menu";
      host.prepend(menu);
    }
    const barRow = document.createElement("div");
    barRow.className = "chip-bar";
    const deptRow = document.createElement("div");
    deptRow.className = "depts";
    deptRow.setAttribute("role", "toolbar");
    deptRow.setAttribute("aria-label", "Departments");
    barRow.append(deptRow);
    const subRow = document.createElement("div");
    subRow.className = "subs";
    subRow.setAttribute("role", "toolbar");
    subRow.setAttribute("aria-label", "Subcategories");
    menu.replaceChildren(barRow, subRow);

    const fallback = departments.some((dept) => dept.id === "power-tools") ? "dept:power-tools" : "all";
    let current = startId || fallback;

    function paintSubs(deptId) {
      subRow.replaceChildren();
      subRow.hidden = !deptId;
      if (!deptId) return;
      rooms.filter((room) => room.groupId === deptId).forEach((room) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "sub" + (current === room.id ? " is-on" : "");
        button.textContent = room.label;
        button.addEventListener("click", () => {
          current = room.id;
          paintDept();
          paintSubs(deptId);
          onPick(room.id);
        });
        subRow.append(button);
      });
    }

    function paintDept() {
      deptRow.replaceChildren();
      const all = document.createElement("button");
      all.type = "button";
      all.className = "dept" + (current === "all" ? " is-on" : "");
      all.dataset.deptId = "all";
      all.textContent = "All";
      all.addEventListener("click", () => {
        current = "all";
        paintDept();
        paintSubs("");
        onPick("all");
      });
      if (onHover) all.addEventListener("pointerenter", () => onHover(""));
      deptRow.append(all);
      departments.forEach((dept) => {
        const button = document.createElement("button");
        button.type = "button";
        const on = current === "dept:" + dept.id || rooms.some((room) => room.groupId === dept.id && room.id === current);
        button.className = "dept" + (on ? " is-on" : "");
        button.dataset.deptId = dept.id;
        button.textContent = dept.label;
        button.addEventListener("click", () => {
          current = "dept:" + dept.id;
          paintDept();
          paintSubs(dept.id);
          onPick(current);
        });
        if (onHover) {
          button.addEventListener("pointerenter", () => onHover(dept.id));
          button.addEventListener("pointerleave", () => onHover(""));
        }
        deptRow.append(button);
      });
      const active = deptRow.querySelector(".dept.is-on");
      if (active && active.scrollIntoView) {
        active.scrollIntoView({ inline: "nearest", block: "nearest" });
      }
    }

    function select(nextId, notify) {
      current = nextId || "all";
      const openDept = current.indexOf("dept:") === 0
        ? current.slice(5)
        : (rooms.find((room) => room.id === current) || {}).groupId || "";
      paintDept();
      paintSubs(openDept);
      if (notify !== false) onPick(current);
    }

    select(current, true);
    return { select: select, bar: barRow };
  }

  function matches(item, query) {
    if (!query) return true;
    const blob = [item.name, item.line, item.sku, item.roomLabel].join(" ").toLowerCase();
    return query.toLowerCase().split(/\s+/).every((word) => blob.includes(word));
  }

  const sheet = document.createElement("dialog");
  sheet.className = "sheet preview";
  sheet.innerHTML =
    '<div class="preview-grid">' +
      '<div class="preview-stage"><img alt=""></div>' +
      '<div class="preview-copy">' +
        '<button class="sheet-close" type="button">Close</button>' +
        '<p class="kicker"></p>' +
        '<h2></h2>' +
        '<p class="sku"></p>' +
        '<p class="line"></p>' +
        '<p class="fine">Where to buy</p>' +
        '<div class="buy-list"></div>' +
        '<div class="sheet-actions">' +
          '<a class="ghost" target="_blank" rel="noreferrer noopener">View on Milwaukee</a>' +
        '</div>' +
        '<p class="fine concept-note">Each button is a retailer that lists this SKU. Nothing is sold on this page. <a href="/privacy/">Privacy</a>.</p>' +
      '</div>' +
    '</div>';
  document.body.append(sheet);
  const sheetImg = sheet.querySelector("img");

  sheet.querySelector(".sheet-close").addEventListener("click", () => sheet.close());
  sheet.addEventListener("click", (event) => {
    if (event.target === sheet) sheet.close();
  });

  function open(item) {
    if (!item) return;
    sheet.querySelector(".kicker").textContent = [item.group, item.roomLabel].filter(Boolean).join(" · ");
    sheetImg.src = item.src;
    sheetImg.alt = item.name;
    sheet.querySelector("h2").textContent = item.name;
    sheet.querySelector(".sku").textContent = "SKU " + item.sku;
    sheet.querySelector(".line").textContent = item.line || "";
    const list = sheet.querySelector(".buy-list");
    list.replaceChildren();
    (item.buy || []).forEach((seller) => {
      const link = document.createElement("a");
      link.className = "buy";
      link.href = seller.href;
      link.target = "_blank";
      link.rel = "noreferrer noopener";
      const name = document.createElement("span");
      name.textContent = seller.name;
      name.style.color = "inherit";
      name.style.letterSpacing = "0";
      name.style.textTransform = "none";
      name.style.fontSize = "0.95rem";
      const action = document.createElement("span");
      action.textContent = "Buy";
      link.append(name, action);
      list.append(link);
    });
    const milwaukee = sheet.querySelector(".ghost");
    milwaukee.href = item.href || "";
    milwaukee.hidden = !item.href;
    if (!sheet.open) sheet.showModal();
  }

  document.querySelectorAll(".find").forEach((form) => {
    form.addEventListener("submit", (event) => event.preventDefault());
  });

  window.MilwaukeeShop = {
    rooms: rooms,
    departments: departments,
    bySku: bySku,
    money: money,
    renderChips: renderChips,
    matches: matches,
    open: open,
    home: function () { return base; }
  };
})();

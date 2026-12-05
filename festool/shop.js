/* Shared catalog, cart, and product sheet.
   Paths and checkout come from config.js so the folder can move onto Festool's domain. */
(function () {
  const cfg = window.FESTOOL_CONFIG || {};
  const data = window.FESTOOL || { rooms: [] };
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
    room.items.forEach((item) => {
      item.room = room.id;
      item.roomLabel = room.label;
      item.group = room.group;
      item.href = shopHref(item.href);
      item.src = base + "images/" + item.sku + ".webp?v=ps2";
      item.thumb = base + "images/sm/" + item.sku + ".webp?v=1";
      item.tiny = base + "images/xs/" + item.sku + ".webp?v=1";
      bySku.set(item.sku, item);
    });
  });

  document.querySelectorAll(".logo").forEach((node) => {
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

  const key = "festool-concept-bag";
  const listeners = new Set();

  function money(value) {
    const amount = Number(value);
    if (!amount) return "";
    return amount.toLocaleString(cfg.locale || "en-US", {
      style: "currency",
      currency: cfg.currency || "USD",
      maximumFractionDigits: 0
    });
  }

  function load() {
    try {
      const items = JSON.parse(localStorage.getItem(key)) || [];
      return items.filter((item) => bySku.has(item.sku) && item.qty > 0);
    } catch (err) {
      return [];
    }
  }

  function write(items) {
    localStorage.setItem(key, JSON.stringify(items));
    paintCount();
    listeners.forEach((fn) => fn(items));
  }

  function paintCount() {
    const count = load().reduce((sum, item) => sum + item.qty, 0);
    document.querySelectorAll("[data-bag-count]").forEach((node) => {
      node.textContent = String(count);
      node.hidden = count === 0;
    });
  }

  function add(sku, qty) {
    const items = load();
    const found = items.find((item) => item.sku === sku);
    if (found) found.qty += qty || 1;
    else items.push({ sku: sku, qty: qty || 1 });
    write(items);
  }

  function setQty(sku, qty) {
    const next = load().map((item) => item.sku === sku ? { sku: sku, qty: qty } : item).filter((item) => item.qty > 0);
    write(next);
  }

  function remove(sku) {
    write(load().filter((item) => item.sku !== sku));
  }

  function lines() {
    return load().map((item) => ({
      item: bySku.get(item.sku),
      qty: item.qty,
      sku: item.sku
    })).filter((line) => line.item);
  }

  /* The shape Festool's cart would receive. sku is their article number. */
  function payload() {
    return lines().map((line) => ({
      sku: line.sku,
      qty: line.qty,
      name: line.item.name,
      price: line.item.price,
      href: line.item.href
    }));
  }

  function checkout() {
    const order = payload();
    const handoff = cfg.checkout || {};
    const mode = handoff.mode || "concept";
    if (mode === "callback" && typeof cfg.onCheckout === "function") {
      cfg.onCheckout(order);
      return order;
    }
    if (mode === "redirect") {
      const template = handoff.url || ((cfg.shopOrigin || "") + "/cart?lines={lines}");
      const packed = order.map((line) => line.sku + ":" + line.qty).join(",");
      window.location.assign(template.replace("{lines}", encodeURIComponent(packed)));
      return order;
    }
    openReview();
    return order;
  }

  function total() {
    return lines().reduce((sum, line) => sum + line.item.price * line.qty, 0);
  }

  function subscribe(fn) {
    listeners.add(fn);
    return function () { listeners.delete(fn); };
  }

  const view = document.body.dataset.view || "canvas";
  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === view) link.setAttribute("aria-current", "page");
  });

  function renderChips(onPick, startId, onHover) {
    const host = document.getElementById("chips");
    if (!host) return null;
    host.replaceChildren();
    const wrap = document.createElement("div");
    wrap.className = "menu";
    const bar = document.createElement("div");
    bar.className = "chip-bar";
    const rail = document.createElement("div");
    rail.className = "depts";
    bar.append(rail);
    wrap.append(bar);
    host.append(wrap);

    let group = "";
    const buttons = [];

    function select(id, fire) {
      const target = id || "all";
      buttons.forEach((node) => {
        const on = node.dataset.room === target;
        node.classList.toggle("is-on", on);
        if (on) node.scrollIntoView({ behavior: "auto", inline: "nearest", block: "nearest" });
      });
      if (fire !== false && onPick) onPick(target);
    }

    function make(id, label, pressed) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "dept" + (pressed ? " is-on" : "");
      button.textContent = label;
      button.dataset.room = id;
      button.addEventListener("click", () => select(id, true));
      if (onHover && id !== "all") {
        button.addEventListener("pointerenter", () => onHover(id));
        button.addEventListener("pointerleave", () => onHover(""));
      }
      buttons.push(button);
      rail.append(button);
    }

    make("all", "All", !startId || startId === "all");
    rooms.forEach((room) => {
      if (room.group !== group) {
        const mark = document.createElement("span");
        mark.className = "chip-group";
        mark.textContent = room.group;
        rail.append(mark);
        group = room.group;
      }
      make(room.id, room.label, startId === room.id);
    });
    return { select: select, bar: bar };
  }

  function matches(item, query) {
    if (!query) return true;
    const blob = [item.name, item.line, item.sku, item.roomLabel, item.note].join(" ").toLowerCase();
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
        '<p class="price"></p>' +
        '<p class="fine"></p>' +
        '<div class="sheet-actions">' +
          '<button class="add" type="button">Add to cart</button>' +
          '<a class="ghost" target="_blank" rel="noreferrer noopener">View on Festool</a>' +
        '</div>' +
        '<p class="fine concept-note">Concept cart for Festool. Prices are the ones published on festoolusa.com. Nothing is charged here. <a href="/privacy/">Privacy</a>.</p>' +
      '</div>' +
    '</div>';
  document.body.append(sheet);
  const sheetImg = sheet.querySelector("img");
  const sheetAdd = sheet.querySelector(".add");
  let openSku = "";

  sheet.querySelector(".sheet-close").addEventListener("click", () => sheet.close());
  sheet.addEventListener("click", (event) => {
    if (event.target === sheet) sheet.close();
  });
  sheetAdd.addEventListener("click", () => {
    if (!openSku) return;
    add(openSku, 1);
    sheetAdd.textContent = "Added";
  });

  function open(item) {
    if (!item) return;
    openSku = item.sku;
    sheet.querySelector(".kicker").textContent = [item.group, item.roomLabel].filter(Boolean).join(" · ");
    sheetImg.src = item.src;
    sheetImg.alt = item.name;
    sheet.querySelector("h2").textContent = item.name;
    sheet.querySelector(".sku").textContent = "Article " + item.sku;
    sheet.querySelector(".line").textContent = item.line || "";
    sheet.querySelector(".price").textContent = money(item.price) || "See Festool for the current price";
    sheet.querySelector(".fine").textContent = item.note || "";
    const festool = sheet.querySelector(".ghost");
    festool.href = item.href;
    festool.hidden = !item.href;
    sheetAdd.textContent = "Add to cart";
    if (!sheet.open) sheet.showModal();
  }

  const review = document.createElement("dialog");
  review.className = "sheet";
  review.innerHTML =
    '<button class="sheet-close" type="button">Close</button>' +
    '<p class="kicker">Your system</p>' +
    '<h2>' + ((cfg.checkout && cfg.checkout.mode && cfg.checkout.mode !== "concept") ? "Hand off to Festool" : "Concept cart") + '</h2>' +
    '<ol class="review-list"></ol>' +
    '<p class="review-total"><span>Total</span><strong></strong></p>' +
    '<div class="sheet-actions">' +
      '<button class="review-copy" type="button">Copy the list</button>' +
    '</div>' +
    '<p class="fine">Each line is a Festool article number. This concept keeps the list in the browser. The same button is ready to hand those numbers to the Festool cart.</p>';
  document.body.append(review);
  review.querySelector(".sheet-close").addEventListener("click", () => review.close());
  review.addEventListener("click", (event) => {
    if (event.target === review) review.close();
  });

  function openReview() {
    const list = review.querySelector(".review-list");
    list.replaceChildren();
    const bag = lines();
    bag.forEach((line) => {
      const row = document.createElement("li");
      const img = document.createElement("img");
      img.src = line.item.src;
      img.alt = "";
      const name = document.createElement("div");
      name.textContent = line.qty + " × " + line.item.name;
      const price = document.createElement("div");
      price.textContent = money(line.item.price * line.qty);
      const link = document.createElement("a");
      link.href = line.item.href;
      link.target = "_blank";
      link.rel = "noreferrer noopener";
      link.textContent = line.item.name;
      name.replaceChildren(link);
      row.append(img, name, price);
      list.append(row);
    });
    review.querySelector(".review-total strong").textContent = money(total()) || "$0";
    if (!review.open) review.showModal();
  }

  document.querySelectorAll(".find").forEach((form) => {
    form.addEventListener("submit", (event) => event.preventDefault());
  });

  review.querySelector(".review-copy").addEventListener("click", async () => {
    const text = lines().map((line) => line.qty + " × " + line.item.name + " (" + line.sku + ") " + money(line.item.price)).join("\n")
      + "\nTotal " + (money(total()) || "$0");
    try {
      await navigator.clipboard.writeText(text);
      review.querySelector(".review-copy").textContent = "Copied";
    } catch (err) {
      review.querySelector(".review-copy").textContent = "Select the list to copy";
    }
  });

  paintCount();

  window.FestoolShop = {
    rooms: rooms,
    bySku: bySku,
    money: money,
    load: load,
    lines: lines,
    total: total,
    add: add,
    setQty: setQty,
    remove: remove,
    subscribe: subscribe,
    renderChips: renderChips,
    matches: matches,
    open: open,
    openReview: openReview,
    checkout: checkout,
    order: payload,
    home: function () { return base; },
    buttonLabel: function () { return (cfg.checkout && cfg.checkout.button) || "Review this system"; },
    count: function () { return load().reduce((sum, item) => sum + item.qty, 0); }
  };
})();

/* Infinite canvas for the whole Festool catalog, and the same surface used as the cart. */
(function () {
  const shop = window.FestoolShop;
  const stage = document.getElementById("stage");
  if (!shop || !stage) return;

  const cartMode = document.body.dataset.view === "cart";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CELL = cartMode ? 230 : 168;
  const GAP = cartMode ? 46 : 26;
  const ROOM_GAP_X = 96;
  const ROOM_GAP_Y = 120;
  const LABEL = 58;
  const ROW = 1760;

  stage.classList.add("is-canvas");
  stage.tabIndex = 0;
  stage.setAttribute("role", "application");
  stage.setAttribute("aria-label", cartMode ? "Tools in the cart, on an infinite canvas" : "Festool products on an infinite canvas");

  const world = document.createElement("div");
  world.className = "world";
  stage.append(world);

  const hint = document.createElement("p");
  hint.className = "hint";
  hint.textContent = cartMode ? "Drag the table. Scroll to come closer." : "Drag to move. Scroll to zoom.";
  stage.append(hint);

  const zoom = document.createElement("div");
  zoom.className = "zoom";
  zoom.innerHTML = '<button type="button" data-zoom="in" aria-label="Zoom in">+</button><button type="button" data-zoom="out" aria-label="Zoom out">−</button><button type="button" data-zoom="fit">Fit</button>';
  stage.append(zoom);

  let dock = null;
  let empty = null;
  if (cartMode) {
    empty = document.createElement("div");
    empty.className = "empty";
    empty.innerHTML = '<div><h2>The table is clear</h2><p>Add a tool from the canvas or the carousel. It lands here, cut out, ready to build a system.</p><a href="' + shop.home() + '">Open the canvas</a></div>';
    stage.append(empty);
    dock = document.createElement("div");
    dock.className = "dock";
    dock.hidden = true;
    dock.innerHTML = '<p><span id="dock-count"></span><strong id="dock-total"></strong></p><button type="button" id="review"></button>';
    dock.querySelector("#review").textContent = shop.buttonLabel();
    stage.append(dock);
    dock.querySelector("#review").addEventListener("click", () => shop.checkout());
  }

  const query = document.getElementById("query");
  let volt = "";
  const cam = { x: 0, y: 0, k: 1 };
  const goal = { x: 0, y: 0, k: 1 };
  let extent = { w: 1, h: 1 };
  let kMin = 0.08;
  let kMax = 6;
  let view = { w: 1, h: 1 };
  let raf = 0;
  let dragged = false;
  let lastMove = 0;
  const speed = { x: 0, y: 0 };
  const touches = new Map();
  let slots = [];
  let search = "";

  function clamp(value, low, high) {
    return Math.min(high, Math.max(low, value));
  }

  function voltageOf(item) {
    const name = item.name || "";
    const line = item.line || "";
    const blob = name + " " + line;
    if (/\bCXS 12\b|\bTXS 12\b|\bBP 12\b|\bBP-XS\b|^MXC\b/i.test(name)) return "12";
    if (/18\s*V/i.test(blob) && !/AWG/i.test(blob)) return "18";
    if (/\b18\b/.test(name) && !/AWG|DOMINO|^D \d/i.test(blob)) return "18";
    if (/cordless/i.test(blob)) return "18";
    if (/^(SCA 8|SCA 16|TCL 6|SYS-MC)\b/i.test(name)) return "18";
    if (/^BR 10\b/.test(name)) return "18";
    return "";
  }

  function sourceRooms() {
    if (!cartMode) return shop.rooms.map((room) => ({
      id: room.id,
      label: room.label,
      group: room.group,
      items: room.items.slice()
    }));
    const items = shop.lines().map((line) => Object.assign({ qty: line.qty }, line.item));
    return items.length ? [{ id: "cart", label: "Your system", group: "Cart", items: items }] : [];
  }

  function metrics(count) {
    const stride = CELL + GAP;
    let cols = 1;
    if (count > 1) {
      cols = cartMode
        ? Math.max(2, Math.min(6, Math.ceil(Math.sqrt(count * 1.15))))
        : Math.max(2, Math.min(Math.ceil(Math.sqrt(count * 1.65)), count));
    }
    const rows = Math.ceil(count / cols);
    const gridW = cols * stride - GAP;
    const roomH = LABEL + rows * stride - GAP;
    const roomW = cartMode ? gridW : Math.max(gridW, 520);
    return { cols, roomW, roomH, stride, gridW };
  }

  function packSize(specs, width) {
    let x = 40;
    let y = 36;
    let rowH = 0;
    let maxX = 40;
    specs.forEach((spec) => {
      if (x > 40 && x + spec.roomW > width) {
        x = 40;
        y += rowH + ROOM_GAP_Y;
        rowH = 0;
      }
      x += spec.roomW + ROOM_GAP_X;
      maxX = Math.max(maxX, x);
      rowH = Math.max(rowH, spec.roomH);
    });
    return { w: Math.max(maxX, 400), h: y + rowH + 80 };
  }

  function squareShelf(specs) {
    const area = specs.reduce((sum, spec) => sum + (spec.roomW + ROOM_GAP_X) * (spec.roomH + ROOM_GAP_Y), 0);
    let lo = 800;
    let hi = Math.max(1600, Math.sqrt(area) * 3);
    let best = (lo + hi) / 2;
    let bestScore = Infinity;
    for (let pass = 0; pass < 16; pass++) {
      const mid = (lo + hi) / 2;
      const packed = packSize(specs, mid);
      const ratio = packed.w / packed.h;
      const score = Math.abs(Math.log(ratio));
      if (score < bestScore) {
        bestScore = score;
        best = mid;
      }
      if (ratio < 1.04) lo = mid;
      else hi = mid;
    }
    return best;
  }

  function seat(room, spec) {
    const pad = Math.max(0, (spec.roomW - spec.gridW) / 2);
    room.w = spec.roomW;
    room.h = spec.roomH;
    room.items.forEach((item, index) => {
      const col = index % spec.cols;
      const row = Math.floor(index / spec.cols);
      const ratio = (item.w || 1) / (item.h || 1);
      const pw = ratio >= 1 ? CELL : CELL * ratio;
      const ph = ratio >= 1 ? CELL / ratio : CELL;
      item.lx = pad + col * spec.stride + (CELL - pw) / 2;
      item.ly = LABEL + row * spec.stride + (CELL - ph) / 2;
      item.pw = pw;
      item.ph = ph;
    });
  }

  function layout(rooms) {
    const specs = rooms.map((room) => ({
      room,
      ...metrics(Math.max(room.items.length, 1))
    }));
    if (!cartMode) specs.sort((a, b) => b.room.items.length - a.room.items.length);
    const shelf = cartMode ? ROW : squareShelf(specs);
    let x = 40;
    let y = 36;
    let rowH = 0;
    let maxX = 40;
    specs.forEach((spec) => {
      if (x > 40 && x + spec.roomW > shelf) {
        x = 40;
        y += rowH + ROOM_GAP_Y;
        rowH = 0;
      }
      spec.room.x = x;
      spec.room.y = y;
      seat(spec.room, spec);
      x += spec.roomW + ROOM_GAP_X;
      maxX = Math.max(maxX, x);
      rowH = Math.max(rowH, spec.roomH);
    });
    extent = { w: Math.max(maxX, 400), h: y + rowH + 80 };
    world.style.width = extent.w + "px";
    world.style.height = extent.h + "px";
  }

  function build() {
    world.replaceChildren();
    slots = [];
    const rooms = sourceRooms();
    if (empty) empty.hidden = rooms.length > 0;
    if (dock) dock.hidden = rooms.length === 0;
    if (!rooms.length) {
      extent = { w: 1, h: 1 };
      return;
    }
    layout(rooms);
    rooms.forEach((room) => {
      const label = document.createElement("h2");
      label.className = "room-label";
      label.style.left = room.x + "px";
      label.style.top = (room.y - 4) + "px";
      const strong = document.createElement("strong");
      strong.textContent = room.label;
      const meta = document.createElement("span");
      meta.textContent = room.group + " · " + room.items.length;
      label.append(strong, meta);
      world.append(label);
      room.items.forEach((item) => {
        const slot = document.createElement("div");
        slot.className = "slot";
        slot.style.left = (room.x + item.lx) + "px";
        slot.style.top = (room.y + item.ly) + "px";
        slot.style.width = item.pw + "px";
        slot.style.height = (item.ph + 46) + "px";
        const button = document.createElement("button");
        button.type = "button";
        button.className = "piece" + (item.cut ? "" : " is-plate");
        button.dataset.sku = item.sku;
        item.volt = voltageOf(item);
        if (item.volt) button.dataset.volt = item.volt;
        const price = shop.money(item.price);
        button.setAttribute("aria-label", [item.name, item.line, price].filter(Boolean).join(", "));
        const img = document.createElement("img");
        img.alt = "";
        img.draggable = false;
        img.decoding = "async";
        const tag = document.createElement("span");
        tag.className = "tag";
        const name = document.createElement("span");
        name.className = "tag-name";
        name.textContent = item.name;
        const cost = document.createElement("span");
        cost.className = "tag-price";
        cost.textContent = cartMode && item.qty > 1 ? item.qty + " · " + shop.money(item.price * item.qty) : (price || item.line || "");
        tag.append(name, cost);
        button.append(img, tag);
        button.addEventListener("click", (event) => {
          event.stopPropagation();
          if (dragged) return;
          shop.open(item);
        });
        slot.append(button);
        if (cartMode) {
          img.src = item.src;
        }
        if (cartMode) {
          const qty = document.createElement("div");
          qty.className = "qty";
          qty.innerHTML = '<button type="button" data-step="-1" aria-label="Fewer">−</button><span></span><button type="button" data-step="1" aria-label="More">+</button>';
          qty.querySelector("span").textContent = String(item.qty || 1);
          qty.addEventListener("pointerdown", (event) => event.stopPropagation());
          qty.addEventListener("click", (event) => {
            const step = event.target.closest("[data-step]");
            if (!step) return;
            const next = (item.qty || 1) + Number(step.dataset.step);
            if (next <= 0) shop.remove(item.sku);
            else shop.setQty(item.sku, next);
          });
          slot.append(qty);
        }
        world.append(slot);
        slots.push({ item: item, room: room, el: slot, img: img, loaded: cartMode });
      });
    });
    applySearch();
    applyVoltage();
  }

  function applyVoltage() {
    slots.forEach((slot) => {
      const onPack = !volt || slot.item.volt === volt;
      slot.el.classList.toggle("is-dim", Boolean(volt) && !onPack);
    });
    document.querySelectorAll(".volt").forEach((button) => {
      const on = button.dataset.volt === volt;
      button.classList.toggle("is-on", on);
      button.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function measure() {
    view = { w: stage.clientWidth, h: stage.clientHeight };
    if (view.w < 40 || view.h < 40 || extent.w < 2 || extent.h < 2) return false;
    const fit = Math.min(view.w / extent.w, view.h / extent.h);
    kMin = Math.max(0.05, Math.min(fit * 0.65, 0.55));
    kMax = Math.max(fit * 1.8, (Math.min(view.w, view.h) * 0.86) / 100);
    return true;
  }

  function limit() {
    const margin = 48;
    const minX = view.w - extent.w * goal.k - margin;
    const maxX = margin;
    goal.x = minX < maxX ? clamp(goal.x, minX, maxX) : (view.w - extent.w * goal.k) / 2;
    const minY = view.h - extent.h * goal.k - margin;
    const maxY = margin;
    goal.y = minY < maxY ? clamp(goal.y, minY, maxY) : (view.h - extent.h * goal.k) / 2;
    goal.k = clamp(goal.k, kMin, kMax);
  }

  function paint() {
    world.style.transform = "translate(" + cam.x.toFixed(1) + "px," + cam.y.toFixed(1) + "px) scale(" + cam.k.toFixed(4) + ")";
    const named = cam.k * CELL > 118;
    slots.forEach((slot) => {
      slot.el.classList.toggle("is-named", named);
      if (slot.loaded) return;
      const left = slot.room.x + slot.item.lx;
      const top = slot.room.y + slot.item.ly;
      const x = left * cam.k + cam.x;
      const y = top * cam.k + cam.y;
      const w = slot.item.pw * cam.k;
      const h = slot.item.ph * cam.k;
      if (x > view.w + 240 || y > view.h + 240 || x + w < -240 || y + h < -240) return;
      slot.img.src = slot.item.src;
      slot.loaded = true;
    });
  }

  function move(animate) {
    if (!animate || reduce) {
      cam.x = goal.x;
      cam.y = goal.y;
      cam.k = goal.k;
      paint();
      return;
    }
    if (raf) return;
    const step = () => {
      cam.x += (goal.x - cam.x) * 0.22;
      cam.y += (goal.y - cam.y) * 0.22;
      cam.k += (goal.k - cam.k) * 0.22;
      const settled = Math.abs(goal.x - cam.x) < 0.4 && Math.abs(goal.y - cam.y) < 0.4 && Math.abs(goal.k - cam.k) < 0.001;
      if (settled) {
        cam.x = goal.x;
        cam.y = goal.y;
        cam.k = goal.k;
        raf = 0;
      } else {
        raf = requestAnimationFrame(step);
      }
      paint();
    };
    raf = requestAnimationFrame(step);
  }

  function zoomAt(factor, sx, sy, animate) {
    const next = clamp(goal.k * factor, kMin, kMax);
    const wx = (sx - goal.x) / goal.k;
    const wy = (sy - goal.y) / goal.k;
    goal.k = next;
    goal.x = sx - wx * next;
    goal.y = sy - wy * next;
    limit();
    move(animate);
  }

  function frame(rect) {
    if (!measure()) return;
    const k = clamp(Math.min(view.w / rect.w, view.h / rect.h) * 0.86, kMin, kMax);
    goal.k = k;
    goal.x = (view.w - rect.w * k) / 2 - rect.x * k;
    goal.y = (view.h - rect.h * k) / 2 - rect.y * k;
    limit();
    move(true);
  }

  function fit() {
    if (cartMode && slots.length) {
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = 0;
      let y1 = 0;
      slots.forEach((slot) => {
        const x = slot.room.x + slot.item.lx;
        const y = slot.room.y + slot.item.ly;
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x + slot.item.pw);
        y1 = Math.max(y1, y + slot.item.ph + 70);
      });
      frame({ x: x0 - 48, y: y0 - 72, w: x1 - x0 + 96, h: y1 - y0 + 120 });
      return;
    }
    frame({ x: 0, y: 0, w: extent.w, h: extent.h });
  }

  function focusRoom(id) {
    if (id === "all") {
      fit();
      return;
    }
    const slot = slots.find((entry) => entry.room.id === id);
    if (!slot) return;
    frame({
      x: slot.room.x - 36,
      y: slot.room.y - 48,
      w: slot.room.w + 72,
      h: slot.room.h + 80
    });
  }

  function applySearch() {
    slots.forEach((slot) => {
      slot.el.classList.toggle("is-off", !shop.matches(slot.item, search));
    });
  }

  function point(event) {
    const box = stage.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  if (!cartMode) {
    shop.renderChips((id) => focusRoom(id));
    const packs = { "18": 0, "12": 0 };
    shop.rooms.forEach((room) => {
      room.items.forEach((item) => {
        const pack = voltageOf(item);
        if (packs[pack] != null) packs[pack] += 1;
      });
    });
    const bar = document.createElement("div");
    bar.className = "volts";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Battery voltage");
    ["18", "12"].forEach((pack) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "volt";
      button.dataset.volt = pack;
      button.setAttribute("aria-pressed", "false");
      const strong = document.createElement("strong");
      strong.textContent = pack + "V";
      const note = document.createElement("span");
      note.textContent = packs[pack] + " share this pack";
      button.append(strong, note);
      button.addEventListener("click", () => {
        volt = volt === pack ? "" : pack;
        applyVoltage();
      });
      bar.append(button);
    });
    const chips = document.getElementById("chips");
    if (chips) chips.append(bar);
  } else {
    const chips = document.getElementById("chips");
    if (chips) chips.hidden = true;
  }

  function openOn() {
    if (!measure()) return;
    if (cartMode) fit();
    else {
      const hero = shop.rooms.find((room) => room.id === "tools-cordless-products")
        || shop.rooms.find((room) => room.id === "tools-saws")
        || shop.rooms[0];
      if (hero) focusRoom(hero.id);
      else fit();
    }
  }

  build();
  openOn();
  if (typeof ResizeObserver === "function") {
    let seen = stage.clientWidth;
    new ResizeObserver(() => {
      if (Math.abs(stage.clientWidth - seen) < 2 && cam.k > 0.05) {
        if (measure()) { limit(); move(false); }
        return;
      }
      seen = stage.clientWidth;
      openOn();
    }).observe(stage);
  }
  window.setTimeout(() => hint.classList.add("is-gone"), 2800);

  zoom.addEventListener("click", (event) => {
    const button = event.target.closest("[data-zoom]");
    if (!button) return;
    if (button.dataset.zoom === "fit") fit();
    else zoomAt(button.dataset.zoom === "in" ? 1.35 : 1 / 1.35, view.w / 2, view.h / 2, true);
  });

  stage.addEventListener("pointerdown", (event) => {
    if (event.target.closest(".zoom, .dock, .qty, .empty, .volts")) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.isPrimary) touches.clear();
    touches.set(event.pointerId, point(event));
    dragged = false;
    speed.x = 0;
    speed.y = 0;
    lastMove = event.timeStamp;
    goal.x = cam.x;
    goal.y = cam.y;
    goal.k = cam.k;
    hint.classList.add("is-gone");
  });

  stage.addEventListener("pointermove", (event) => {
    const held = touches.get(event.pointerId);
    if (!held) return;
    const now = point(event);
    if (touches.size === 1) {
      const dx = now.x - held.x;
      const dy = now.y - held.y;
      if (!dragged && Math.hypot(dx, dy) < 6) return;
      dragged = true;
      stage.classList.add("is-dragging");
      try { stage.setPointerCapture(event.pointerId); } catch (err) { /* already released */ }
      const dt = Math.max(1, event.timeStamp - lastMove);
      lastMove = event.timeStamp;
      speed.x = speed.x * 0.4 + (dx / dt) * 0.6;
      speed.y = speed.y * 0.4 + (dy / dt) * 0.6;
      held.x = now.x;
      held.y = now.y;
      goal.x += dx;
      goal.y += dy;
      limit();
      move(false);
      return;
    }
    if (touches.size === 2) {
      const pair = Array.from(touches.values());
      const before = Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y) || 1;
      held.x = now.x;
      held.y = now.y;
      const afterPair = Array.from(touches.values());
      const after = Math.hypot(afterPair[0].x - afterPair[1].x, afterPair[0].y - afterPair[1].y) || 1;
      const midX = (afterPair[0].x + afterPair[1].x) / 2;
      const midY = (afterPair[0].y + afterPair[1].y) / 2;
      zoomAt(after / before, midX, midY, false);
    }
  });

  function release(event) {
    if (!touches.has(event.pointerId)) return;
    touches.delete(event.pointerId);
    if (touches.size) return;
    stage.classList.remove("is-dragging");
    if (dragged && !reduce && event.type === "pointerup" && event.timeStamp - lastMove < 80) {
      goal.x += clamp(speed.x * 140, -480, 480);
      goal.y += clamp(speed.y * 140, -480, 480);
      limit();
      move(true);
    }
  }
  stage.addEventListener("pointerup", release);
  stage.addEventListener("pointercancel", release);

  stage.addEventListener("click", (event) => {
    if (dragged) return;
    const button = event.target.closest(".piece");
    if (!button) return;
    const slot = slots.find((entry) => entry.item.sku === button.dataset.sku);
    if (slot) shop.open(slot.item);
  });

  stage.addEventListener("wheel", (event) => {
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? sizeOr(400) : 1;
    const at = point(event);
    zoomAt(clamp(Math.exp(-event.deltaY * unit * (event.ctrlKey ? 0.01 : 0.0018)), 0.4, 2.2), at.x, at.y, true);
  }, { passive: false });

  function sizeOr(value) { return value; }

  stage.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "+" || event.key === "=") zoomAt(1.3, view.w / 2, view.h / 2, true);
    else if (event.key === "-" || event.key === "_") zoomAt(1 / 1.3, view.w / 2, view.h / 2, true);
    else if (event.key === "0") fit();
    else if (event.key === "ArrowLeft") { goal.x += 80; limit(); move(true); }
    else if (event.key === "ArrowRight") { goal.x -= 80; limit(); move(true); }
    else if (event.key === "ArrowUp") { goal.y += 80; limit(); move(true); }
    else if (event.key === "ArrowDown") { goal.y -= 80; limit(); move(true); }
    else return;
    event.preventDefault();
  });

  if (query) {
    query.addEventListener("input", () => {
      search = query.value.trim();
      applySearch();
      const hit = slots.find((slot) => shop.matches(slot.item, search));
      if (hit && search) {
        frame({
          x: hit.room.x + hit.item.lx - 40,
          y: hit.room.y + hit.item.ly - 40,
          w: hit.item.pw + 80,
          h: hit.item.ph + 100
        });
      }
    });
  }

  window.addEventListener("resize", () => {
    measure();
    limit();
    move(false);
  });

  if (cartMode) {
    function paintDock() {
      if (!dock) return;
      const count = shop.count();
      dock.querySelector("#dock-count").textContent = count === 1 ? "1 tool" : count + " tools";
      dock.querySelector("#dock-total").textContent = shop.money(shop.total()) || "$0";
    }
    paintDock();
    shop.subscribe(() => {
      build();
      openOn();
      paintDock();
    });
  }
})();

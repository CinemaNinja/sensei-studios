/* Infinite canvas for a Milwaukee power-tool wall. No cart: a tool opens where to buy. */
(function () {
  const shop = window.MilwaukeeShop;
  const stage = document.getElementById("stage");
  if (!shop || !stage) return;

  const cartMode = document.body.dataset.view === "cart";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CELL = cartMode ? 230 : 168;
  const GAP = cartMode ? 46 : 22;
  const ROOM_GAP_X = 56;
  const ROOM_GAP_Y = 68;
  const LABEL = 48;
  const SEC_PAD = 90;
  const GUTTER = 28;
  const ROW = 1760;

  stage.classList.add("is-canvas");
  stage.tabIndex = 0;
  stage.setAttribute("role", "application");
  stage.setAttribute("aria-label", cartMode ? "Tools in the cart, on an infinite canvas" : "Milwaukee tools on an infinite canvas");

  const world = document.createElement("div");
  world.className = "world";
  stage.append(world);

  const mapHud = document.createElement("div");
  mapHud.className = "map-hud";
  mapHud.hidden = true;
  stage.append(mapHud);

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
  const cam = { x: 0, y: 0, k: 0.04 };
  const goal = { x: 0, y: 0, k: 0.04 };
  let extent = { w: 1, h: 1 };
  let kMin = 0.08;
  let kMax = 6;
  let view = { w: 1, h: 1 };
  let raf = 0;
  let dragFrame = 0;
  let dragged = false;
  let lastMove = 0;
  const speed = { x: 0, y: 0 };
  const touches = new Map();
  let slots = [];
  let sections = [];
  let plates = [];
  let hudTiles = [];
  let overview = null;
  let live = false;
  let hovered = "";
  let chipApi = null;
  let search = "";

  function clamp(value, low, high) {
    return Math.min(high, Math.max(low, value));
  }

  function voltageOf(item) {
    return item.volt || "";
  }

  function sourceRooms() {
    if (!cartMode) return shop.rooms.map((room) => ({
      id: room.id,
      label: room.label,
      group: room.group,
      groupId: room.groupId,
      groupOrder: room.groupOrder || 0,
      items: room.items.slice()
    }));
    const items = shop.lines().map((line) => Object.assign({ qty: line.qty }, line.item));
    return items.length ? [{ id: "cart", label: "Your system", group: "Cart", items: items }] : [];
  }

  function metrics(count) {
    const stride = CELL + GAP;
    const cols = count <= 1 ? 1 : cartMode
      ? Math.max(2, Math.min(6, Math.ceil(Math.sqrt(count * 1.15))))
      : Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / cols);
    const gridW = cols * stride - GAP;
    const roomH = LABEL + rows * stride - GAP;
    return { cols, roomW: gridW, roomH, stride, gridW };
  }

  /* 2D skyline packer for subcategories inside a category's puzzle rectangle. */
  function packRoomsInBox(roomList, targetW, targetH) {
    const stride = CELL + GAP;
    const ordered = roomList.slice().sort((a, b) => b.items.length - a.items.length);
    const maxCols = Math.max(1, Math.floor((targetW + GAP) / stride));
    const boxAr = targetW / Math.max(1, targetH);
    const boxes = ordered.map((room) => {
      const n = Math.max(1, room.items.length);
      const ar = ordered.length === 1 ? boxAr : clamp(boxAr, 0.75, 1.35);
      let cols = clamp(Math.round(Math.sqrt(n * ar)), 1, maxCols);
      if (cols * Math.ceil(n / cols) - n > cols && cols > 1) {
        cols = clamp(Math.ceil(Math.sqrt(n)), 1, maxCols);
      }
      const rows = Math.ceil(n / cols);
      const gridW = cols * stride - GAP;
      const roomH = LABEL + rows * stride - GAP;
      return { room, cols, rows, gridW, roomW: gridW, roomH, stride };
    });

    let skyline = [{ x: 0, y: 0, w: Math.max(targetW, stride) }];
    const placed = [];
    let maxX = 0;
    let maxY = 0;

    boxes.forEach((box) => {
      const bw = box.roomW;
      const bh = box.roomH;
      const wNeed = bw + ROOM_GAP_X;
      const hNeed = bh + ROOM_GAP_Y;
      let bestY = Infinity;
      let bestX = 0;
      for (let i = 0; i < skyline.length; i++) {
        const sx = skyline[i].x;
        if (sx + bw > targetW + 1) continue;
        let y = 0;
        let rem = bw;
        let j = i;
        while (rem > 0 && j < skyline.length) {
          if (skyline[j].y > y) y = skyline[j].y;
          rem -= skyline[j].w;
          j += 1;
        }
        if (rem > 1) continue;
        if (y < bestY || (y === bestY && sx < bestX)) {
          bestY = y;
          bestX = sx;
        }
      }
      if (!isFinite(bestY)) {
        bestY = maxY ? maxY + ROOM_GAP_Y : 0;
        bestX = 0;
      }
      placed.push({ spec: box, x: bestX, y: bestY });
      maxX = Math.max(maxX, bestX + bw);
      maxY = Math.max(maxY, bestY + bh);

      const segW = Math.min(wNeed, Math.max(bw, targetW - bestX));
      const newSeg = { x: bestX, y: bestY + hNeed, w: segW };
      const x0 = newSeg.x;
      const x1 = newSeg.x + newSeg.w;
      const out = [];
      let inserted = false;
      for (let i = 0; i < skyline.length; i++) {
        const seg = skyline[i];
        const ex = seg.x + seg.w;
        if (ex <= x0) {
          out.push(seg);
        } else if (seg.x >= x1) {
          if (!inserted) { out.push(newSeg); inserted = true; }
          out.push(seg);
        } else {
          if (seg.x < x0) out.push({ x: seg.x, y: seg.y, w: x0 - seg.x });
          if (!inserted) { out.push(newSeg); inserted = true; }
          if (ex > x1) out.push({ x: x1, y: seg.y, w: ex - x1 });
        }
      }
      if (!inserted) out.push(newSeg);
      const merged = [];
      out.forEach((seg) => {
        const prev = merged[merged.length - 1];
        if (prev && prev.y === seg.y && Math.abs(prev.x + prev.w - seg.x) < 0.5) {
          prev.w += seg.w;
        } else {
          merged.push(seg);
        }
      });
      skyline = merged;
    });

    return { w: Math.max(maxX, 1), h: Math.max(maxY, 1), placed };
  }

  /* Squarified treemap (Bruls, Huizing, van Wijk) packing categories into a flush square. */
  function squarify(items, x, y, w, h) {
    const total = items.reduce((sum, item) => sum + item.area, 0);
    if (!items.length || total <= 0) return [];
    const scale = (w * h) / total;
    const scaled = items.map((item) => ({ id: item.id, area: item.area * scale }));
    const rects = [];

    function worst(row, side) {
      if (!row.length || side <= 0) return Infinity;
      let sum = 0;
      let rMax = 0;
      let rMin = Infinity;
      for (let i = 0; i < row.length; i++) {
        const a = row[i].area;
        sum += a;
        if (a > rMax) rMax = a;
        if (a < rMin) rMin = a;
      }
      const s2 = sum * sum;
      const w2 = side * side;
      return Math.max((w2 * rMax) / s2, s2 / (w2 * rMin));
    }

    function commit(row, rx, ry, rw, rh) {
      const sum = row.reduce((acc, item) => acc + item.area, 0);
      if (rw >= rh) {
        const colW = sum / rh;
        let cy = ry;
        row.forEach((item) => {
          const ch = item.area / colW;
          rects.push({ id: item.id, x: rx, y: cy, w: colW, h: ch });
          cy += ch;
        });
        return { x: rx + colW, y: ry, w: rw - colW, h: rh };
      }
      const rowH = sum / rw;
      let cx = rx;
      row.forEach((item) => {
        const cw = item.area / rowH;
        rects.push({ id: item.id, x: cx, y: ry, w: cw, h: rowH });
        cx += cw;
      });
      return { x: rx, y: ry + rowH, w: rw, h: rh - rowH };
    }

    let box = { x, y, w, h };
    let row = [];
    for (let i = 0; i < scaled.length; i++) {
      const item = scaled[i];
      const side = Math.min(box.w, box.h);
      if (!row.length || worst(row.concat(item), side) <= worst(row, side)) {
        row.push(item);
      } else {
        box = commit(row, box.x, box.y, box.w, box.h);
        row = [item];
      }
    }
    if (row.length) commit(row, box.x, box.y, box.w, box.h);
    return rects;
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
    if (cartMode) {
      const specs = rooms.map((room) => ({ room, ...metrics(Math.max(room.items.length, 1)) }));
      const shelf = ROW;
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
      sections = [];
      return;
    }

    const stride = CELL + GAP;
    const groups = new Map();
    rooms.forEach((room) => {
      const id = room.groupId || "catalog";
      if (!groups.has(id)) {
        groups.set(id, {
          id: id,
          label: room.group || room.label,
          order: room.groupOrder || 0,
          rooms: [],
          count: 0
        });
      }
      const entry = groups.get(id);
      entry.rooms.push(room);
      entry.count += room.items.length;
    });

    const weights = new Map();
    groups.forEach((group, id) => {
      const estArea = group.rooms.reduce((sum, room) => {
        const n = Math.max(1, room.items.length);
        return sum + n * stride * stride + LABEL * Math.ceil(Math.sqrt(n)) * stride;
      }, 0);
      const estW = Math.max(stride, Math.sqrt(estArea) * 1.15);
      const trial = packRoomsInBox(group.rooms, estW, estW);
      weights.set(id, Math.max((trial.w + SEC_PAD * 2) * (trial.h + SEC_PAD * 2), 820 * 820));
    });

    let side = 1000;
    let rects = [];
    for (let pass = 0; pass < 4; pass++) {
      const ordered = Array.from(weights.entries())
        .map(([id, area]) => ({ id, area }))
        .sort((a, b) => b.area - a.area);
      const sumArea = ordered.reduce((sum, item) => sum + item.area, 0);
      side = Math.ceil(Math.sqrt(sumArea) * 1.06);
      rects = squarify(ordered, 0, 0, side, side);
      let overflow = false;
      rects.forEach((rect) => {
        const group = groups.get(rect.id);
        const iw = Math.max(stride, rect.w - SEC_PAD * 2);
        const ih = Math.max(stride, rect.h - SEC_PAD * 2);
        const packed = packRoomsInBox(group.rooms, iw, ih);
        if (packed.w > iw || packed.h > ih) {
          const bump = Math.max(packed.w / iw, packed.h / ih) * 1.06;
          weights.set(rect.id, weights.get(rect.id) * bump);
          overflow = true;
        }
      });
      if (!overflow) break;
    }

    const margin = 48;
    const halfG = GUTTER / 2;
    const next = [];
    rects.forEach((rect) => {
      const group = groups.get(rect.id);
      const sx = margin + rect.x + halfG;
      const sy = margin + rect.y + halfG;
      const sw = Math.max(stride, rect.w - GUTTER);
      const sh = Math.max(stride, rect.h - GUTTER);
      const iw = Math.max(stride, sw - (SEC_PAD - halfG) * 2);
      const ih = Math.max(stride, sh - (SEC_PAD - halfG) * 2);
      const packed = packRoomsInBox(group.rooms, iw, ih);
      const ox = sx + Math.max(24, (sw - packed.w) / 2);
      const oy = sy + Math.max(24, (sh - packed.h) / 2);
      const specs = [];
      packed.placed.forEach((entry) => {
        entry.spec.room.x = ox + entry.x;
        entry.spec.room.y = oy + entry.y;
        seat(entry.spec.room, entry.spec);
        specs.push(entry.spec);
      });
      next.push({
        id: group.id,
        label: group.label,
        count: group.count,
        order: group.order,
        x: sx,
        y: sy,
        w: sw,
        h: sh,
        specs: specs
      });
    });

    sections = next;
    extent = { w: side + margin * 2, h: side + margin * 2 };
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
        slots.push({ item: item, room: room, el: slot, img: img, lod: -1, culled: false, shown: "" });
      });
    });
    applySearch();
    applyVoltage();
    if (!cartMode) mountOverview();
  }

  function highlight(id) {
    hovered = id || "";
    plates.forEach((plate) => {
      const hot = Boolean(hovered) && plate.dataset.id === hovered;
      plate.classList.toggle("is-hot", hot);
      plate.classList.toggle("is-quiet", Boolean(hovered) && !hot);
    });
    hudTiles.forEach((entry) => {
      const hot = Boolean(hovered) && entry.section.id === hovered;
      entry.el.classList.toggle("is-hot", hot);
      entry.el.classList.toggle("is-quiet", Boolean(hovered) && !hot);
    });
  }

  function syncPlates() {
    plates.forEach((plate) => {
      plate.hidden = false;
    });
    hudTiles.forEach((entry) => {
      entry.el.hidden = false;
    });
    syncHud();
  }

  function syncHud() {
    if (!hudTiles.length) return;
    mapHud.hidden = live;
    if (live) return;
    const dept = scope.startsWith("dept:") ? scope.slice(5) : "";
    hudTiles.forEach((entry) => {
      const s = entry.section;
      const sx = cam.x + s.x * cam.k;
      const sy = cam.y + s.y * cam.k;
      const sw = s.w * cam.k;
      const sh = s.h * cam.k;
      entry.el.style.transform = "translate3d(" + sx.toFixed(1) + "px," + sy.toFixed(1) + "px,0)";
      entry.el.style.width = sw.toFixed(1) + "px";
      entry.el.style.height = sh.toFixed(1) + "px";
      const focused = Boolean(dept) && s.id === dept && (sw > view.w * 0.52 || sh > view.h * 0.52);
      entry.el.classList.toggle("is-focused", focused);
      const micro = sw < 74 || sh < 34;
      const compact = !micro && (sw < 168 || sh < 58);
      entry.el.classList.toggle("is-micro", micro);
      entry.el.classList.toggle("is-compact", compact);
      entry.el.classList.toggle("is-right", sx + sw * 0.5 > view.w - 96);
      entry.el.classList.toggle("is-left", sx + sw * 0.5 < 96);
    });
  }

  function mountOverview() {
    plates = [];
    hudTiles = [];
    mapHud.replaceChildren();
    overview = document.createElement("div");
    overview.className = "overview";
    world.classList.add("is-map");
    const tracks = [];
    sections.forEach((section) => {
      const maxEdge = 1024;
      const scale = Math.min(1, maxEdge / Math.max(section.w, section.h));
      const bitmapW = Math.max(1, Math.round(section.w * scale));
      const bitmapH = Math.max(1, Math.round(section.h * scale));
      const plate = document.createElement("div");
      plate.className = "plate";
      plate.dataset.id = section.id;
      plate.style.left = section.x + "px";
      plate.style.top = section.y + "px";
      plate.style.width = bitmapW + "px";
      plate.style.height = bitmapH + "px";
      plate.scale = section.w / bitmapW;
      plate.bitmapW = bitmapW;
      plate.style.transform = "scale(" + plate.scale.toFixed(4) + ")";
      plate.classList.add("is-pending");
      const canvas = document.createElement("canvas");
      canvas.width = bitmapW;
      canvas.height = bitmapH;
      const ctx = canvas.getContext("2d", { alpha: false });
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, bitmapW, bitmapH);
      plate.append(canvas);
      overview.append(plate);
      plates.push(plate);

      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "map-tile is-pending";
      tile.dataset.id = section.id;
      tile.setAttribute("aria-label", section.label + ", " + section.count + " products");
      const pill = document.createElement("span");
      pill.className = "map-pill";
      const name = document.createElement("span");
      name.className = "map-name";
      name.textContent = section.label;
      const count = document.createElement("span");
      count.className = "map-count";
      count.textContent = section.count.toLocaleString();
      pill.append(name, count);
      const dot = document.createElement("span");
      dot.className = "map-dot";
      dot.setAttribute("aria-hidden", "true");
      const load = document.createElement("span");
      load.className = "section-load";
      load.setAttribute("role", "progressbar");
      load.setAttribute("aria-label", "Loading " + section.label);
      load.setAttribute("aria-valuemin", "0");
      load.setAttribute("aria-valuemax", "100");
      const loadFill = document.createElement("i");
      load.append(loadFill);
      tile.append(pill, dot, load);
      tile.addEventListener("pointerenter", () => {
        if (!tile.classList.contains("is-focused")) highlight(section.id);
      });
      tile.addEventListener("pointerleave", () => {
        if (hovered === section.id) highlight("");
      });
      tile.addEventListener("click", (event) => {
        if (dragged) return;
        event.stopPropagation();
        if (tile.classList.contains("is-focused")) {
          const pt = point(event);
          zoomAt(Math.max(2.2, 0.28 / Math.max(cam.k, 0.01)), pt.x, pt.y, false);
          return;
        }
        if (chipApi) chipApi.select("dept:" + section.id, true);
        else focusRoom("dept:" + section.id);
      });
      mapHud.append(tile);
      hudTiles.push({ section: section, el: tile });

      const jobs = [];
      section.specs.forEach((spec) => {
        const room = spec.room;
        room.items.forEach((item) => {
          jobs.push({
            ctx: ctx,
            src: item.tiny || item.thumb || item.src,
            x: (room.x + item.lx - section.x) * scale,
            y: (room.y + item.ly - section.y) * scale,
            w: Math.max(1, item.pw * scale),
            h: Math.max(1, item.ph * scale)
          });
        });
      });
      tracks.push({
        section: section,
        plate: plate,
        tile: tile,
        fill: loadFill,
        bar: load,
        jobs: jobs,
        total: jobs.length,
        done: 0
      });
    });
    world.append(overview);
    mapHud.hidden = false;
    const order = tracks.slice().sort((a, b) => (a.section.y - b.section.y) || (a.section.x - b.section.x));
    function paintTrack(track) {
      const ratio = track.total ? 0.08 + 0.92 * (track.done / track.total) : 1;
      const pct = Math.round(Math.min(1, ratio) * 100);
      track.fill.style.transform = "scaleX(" + Math.min(1, ratio).toFixed(4) + ")";
      track.bar.setAttribute("aria-valuenow", String(pct));
    }
    function finishTrack(track) {
      track.plate.classList.remove("is-pending");
      track.tile.classList.remove("is-pending");
      track.tile.classList.add("is-ready");
    }
    function runSection(index) {
      if (index >= order.length) return;
      const track = order[index];
      track.tile.classList.add("is-bar");
      paintTrack(track);
      if (!track.total) {
        finishTrack(track);
        runSection(index + 1);
        return;
      }
      let active = 0;
      let cursor = 0;
      function pump() {
        while (active < 12 && cursor < track.jobs.length) {
          const job = track.jobs[cursor];
          cursor += 1;
          active += 1;
          const img = new Image();
          const settled = () => {
            active -= 1;
            track.done += 1;
            paintTrack(track);
            if (track.done >= track.total) {
              finishTrack(track);
              runSection(index + 1);
            } else {
              pump();
            }
          };
          img.onload = () => {
            job.ctx.drawImage(img, job.x, job.y, job.w, job.h);
            settled();
          };
          img.onerror = settled;
          img.src = job.src;
        }
      }
      pump();
    }
    runSection(0);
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
    kMin = Math.max(0.012, fit * 0.8);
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

  let lastNamed = false;

  /* On-screen tile width picks the bitmap. A visible tile always has a photo.
     under 40px: 32px thumbnail
     56–80px: 128px thumbnail
     112px and up: full photo
     Hysteresis keeps a zoom scrub from swapping every frame.
     Tiles fully outside the viewport are removed from rendering. */
  function nextLod(lod, screen) {
    if (lod >= 2) return screen < 80 ? (screen < 40 ? 0 : 1) : 2;
    if (lod === 1) {
      if (screen >= 112) return 2;
      if (screen < 40) return 0;
      return 1;
    }
    if (screen >= 112) return 2;
    if (screen >= 56) return 1;
    return 0;
  }

  function showBitmap(slot, src) {
    if (slot.shown === src) return;
    slot.shown = src;
    if (!src) slot.img.removeAttribute("src");
    else slot.img.src = src;
  }

  function syncView() {
    if (!overview) return;
    const next = live ? cam.k >= 0.16 : cam.k >= 0.24;
    if (next !== live) {
      live = next;
      overview.classList.toggle("is-hidden", live);
      world.classList.toggle("is-map", !live);
      if (live) syncTiles();
    }
    syncHud();
  }

  function paintTransform() {
    world.style.transform = "translate3d(" + cam.x.toFixed(2) + "px," + cam.y.toFixed(2) + "px,0) scale(" + cam.k.toFixed(5) + ")";
    syncView();
  }

  let tileIdle = 0;

  function armTiles() {
    if (!live) return;
    clearTimeout(tileIdle);
    tileIdle = setTimeout(syncTiles, 80);
  }

  function syncTiles() {
    tileIdle = 0;
    const named = cam.k * CELL > 118;
    if (named !== lastNamed) {
      lastNamed = named;
      slots.forEach((slot) => slot.el.classList.toggle("is-named", named));
    }
    const padIn = 200;
    const padOut = 520;
    slots.forEach((slot) => {
      const left = slot.room.x + slot.item.lx;
      const top = slot.room.y + slot.item.ly;
      const x = left * cam.k + cam.x;
      const y = top * cam.k + cam.y;
      const w = slot.item.pw * cam.k;
      const h = (slot.item.ph + 46) * cam.k;
      const pad = slot.culled ? padIn : padOut;
      const culled = x > view.w + pad || y > view.h + pad || x + w < -pad || y + h < -pad;
      if (culled !== slot.culled) {
        slot.culled = culled;
        slot.el.classList.toggle("is-culled", culled);
      }
      if (culled) {
        if (slot.shown) showBitmap(slot, "");
        if (slot.lod !== -1) slot.lod = -1;
        return;
      }
      const lod = nextLod(slot.lod, w);
      if (lod !== slot.lod) slot.lod = lod;
      const src = lod >= 2 ? slot.item.src : lod === 1 ? (slot.item.thumb || slot.item.tiny || slot.item.src) : (slot.item.tiny || slot.item.thumb || slot.item.src);
      showBitmap(slot, src);
    });
  }

  function move(animate) {
    if (!animate || reduce) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      cam.x = goal.x;
      cam.y = goal.y;
      cam.k = goal.k;
      paintTransform();
      armTiles();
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
        if (live) syncTiles();
      } else {
        raf = requestAnimationFrame(step);
      }
      paintTransform();
    };
    raf = requestAnimationFrame(step);
  }

  function zoomAt(factor, sx, sy, animate) {
    const baseK = animate ? goal.k : cam.k;
    const baseX = animate ? goal.x : cam.x;
    const baseY = animate ? goal.y : cam.y;
    const next = clamp(baseK * factor, kMin, kMax);
    const wx = (sx - baseX) / baseK;
    const wy = (sy - baseY) / baseK;
    goal.k = next;
    goal.x = sx - wx * next;
    goal.y = sy - wy * next;
    limit();
    if (!animate) {
      cam.x = goal.x;
      cam.y = goal.y;
      cam.k = goal.k;
    }
    move(animate);
  }

  function frame(rect, animate) {
    if (!measure()) return;
    const padFactor = rect.w === extent.w && rect.h === extent.h ? 0.94 : 0.9;
    const k = clamp(Math.min(view.w / rect.w, view.h / rect.h) * padFactor, kMin, kMax);
    goal.k = k;
    goal.x = (view.w - rect.w * k) / 2 - rect.x * k;
    goal.y = (view.h - rect.h * k) / 2 - rect.y * k;
    limit();
    move(animate !== false);
  }

  function fit(animate) {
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
      frame({ x: x0 - 48, y: y0 - 72, w: x1 - x0 + 96, h: y1 - y0 + 120 }, animate);
      return;
    }
    frame({ x: 0, y: 0, w: extent.w, h: extent.h }, animate);
  }

  let scope = "all";

  function roomFrame(list) {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = 0;
    let y1 = 0;
    list.forEach((slot) => {
      x0 = Math.min(x0, slot.room.x);
      y0 = Math.min(y0, slot.room.y);
      x1 = Math.max(x1, slot.room.x + slot.room.w);
      y1 = Math.max(y1, slot.room.y + slot.room.h);
    });
    frame({ x: x0 - 36, y: y0 - 48, w: x1 - x0 + 72, h: y1 - y0 + 96 }, false);
  }

  function applyScope() {
    slots.forEach((slot) => {
      let on = true;
      if (scope.startsWith("dept:")) on = slot.room.groupId === scope.slice(5);
      else if (scope !== "all") on = slot.room.id === scope;
      slot.el.classList.toggle("is-scope", !on);
    });
  }

  function focusRoom(id) {
    scope = id || "all";
    applyScope();
    syncPlates();
    highlight("");
    if (scope === "all") {
      fit(false);
      return;
    }
    if (scope.startsWith("dept:")) {
      const deptId = scope.slice(5);
      const sec = sections.find((entry) => entry.id === deptId);
      if (sec) {
        frame({ x: sec.x - 24, y: sec.y - 24, w: sec.w + 48, h: sec.h + 48 }, false);
        return;
      }
      const mine = slots.filter((slot) => slot.room.groupId === deptId);
      if (mine.length) roomFrame(mine);
      return;
    }
    const slot = slots.find((entry) => entry.room.id === scope);
    if (!slot) return;
    frame({
      x: slot.room.x - 36,
      y: slot.room.y - 48,
      w: slot.room.w + 72,
      h: slot.room.h + 80
    }, false);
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
    chipApi = shop.renderChips(
      (id) => focusRoom(id),
      "all",
      (deptId) => { if (!live) highlight(deptId); }
    );
    const packs = { "M18": 0, "M12": 0, "MX": 0 };
    shop.rooms.forEach((room) => {
      room.items.forEach((item) => {
        const pack = voltageOf(item);
        if (packs[pack] != null) packs[pack] += 1;
      });
    });
    const labels = { "M18": "M18", "M12": "M12", "MX": "MX" };
    const bar = document.createElement("div");
    bar.className = "volts";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Battery system");
    ["M18", "M12", "MX"].forEach((pack) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "volt";
      button.dataset.volt = pack;
      button.setAttribute("aria-pressed", "false");
      button.title = (pack === "MX" ? "MX FUEL" : pack) + " — " + packs[pack] + " on this wall";
      const strong = document.createElement("strong");
      strong.textContent = labels[pack];
      const note = document.createElement("span");
      note.textContent = String(packs[pack]);
      button.append(strong, note);
      button.addEventListener("click", () => {
        volt = volt === pack ? "" : pack;
        applyVoltage();
      });
      bar.append(button);
    });
    if (chipApi && chipApi.bar) chipApi.bar.append(bar);
    else {
      const chips = document.getElementById("chips");
      if (chips) chips.append(bar);
    }
  } else {
    const chips = document.getElementById("chips");
    if (chips) chips.hidden = true;
  }

  function openOn() {
    if (!measure()) return;
    if (cartMode) fit();
    else {
      scope = "all";
      applyScope();
      syncPlates();
      highlight("");
      fit(false);
    }
  }

  build();
  openOn();
  if (typeof ResizeObserver === "function") {
    let seen = stage.clientWidth;
    new ResizeObserver(() => {
      if (Math.abs(stage.clientWidth - seen) < 2 && cam.k > kMin * 1.2) {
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
    if (button.dataset.zoom === "fit") {
      if (chipApi) chipApi.select("all", true);
      else focusRoom("all");
    } else zoomAt(button.dataset.zoom === "in" ? 1.35 : 1 / 1.35, view.w / 2, view.h / 2, true);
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
      if (!dragged) {
        dragged = true;
        stage.classList.add("is-dragging");
        try { stage.setPointerCapture(event.pointerId); } catch (err) { /* already released */ }
      }
      const dt = Math.max(1, event.timeStamp - lastMove);
      lastMove = event.timeStamp;
      speed.x = speed.x * 0.4 + (dx / dt) * 0.6;
      speed.y = speed.y * 0.4 + (dy / dt) * 0.6;
      held.x = now.x;
      held.y = now.y;
      goal.x += dx;
      goal.y += dy;
      limit();
      if (!dragFrame) {
        dragFrame = requestAnimationFrame(() => {
          dragFrame = 0;
          move(false);
        });
      }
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
    if (dragFrame) {
      cancelAnimationFrame(dragFrame);
      dragFrame = 0;
      move(false);
    }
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

  let wheelY = 0;
  let wheelAt = null;
  let wheelFrame = 0;
  stage.addEventListener("wheel", (event) => {
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
    const gain = event.ctrlKey ? 0.012 : 0.0016;
    wheelY += event.deltaY * unit * gain;
    wheelAt = point(event);
    if (wheelFrame) return;
    wheelFrame = requestAnimationFrame(() => {
      wheelFrame = 0;
      const dy = wheelY;
      wheelY = 0;
      const at = wheelAt || point(event);
      zoomAt(clamp(Math.exp(-dy), 0.4, 2.4), at.x, at.y, false);
    });
  }, { passive: false });

  function sizeOr(value) { return value; }

  stage.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "+" || event.key === "=") zoomAt(1.3, view.w / 2, view.h / 2, true);
    else if (event.key === "-" || event.key === "_") zoomAt(1 / 1.3, view.w / 2, view.h / 2, true);
    else if (event.key === "0") {
      if (chipApi) chipApi.select("all", true);
      else focusRoom("all");
    }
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

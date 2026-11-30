/* A drag-to-turn carousel of the Festool catalog, in the spirit of the necklace orbit. */
(function () {
  const shop = window.FestoolShop;
  const stage = document.getElementById("stage");
  const orbit = document.getElementById("orbit");
  if (!shop || !stage || !orbit) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hint = document.getElementById("hint");
  const query = document.getElementById("query");
  let room = "all";
  let search = "";
  let list = [];
  let focus = 0;
  let velocity = reduce ? 0 : 0.0011;
  const baseVelocity = velocity;
  let dragging = false;
  let lastX = 0;
  let moved = 0;
  let pressSku = "";
  let glide = 0;
  let seek = null;
  let front = -1;
  let idle = 0;
  let scrubbing = false;
  let wheelV = 0;
  let wheeling = false;
  let wheelTimer = 0;
  const nodes = new Map();

  const halo = document.createElement("div");
  halo.className = "halo";
  halo.setAttribute("aria-hidden", "true");
  const haloImg = document.createElement("img");
  haloImg.alt = "";
  halo.append(haloImg);
  orbit.append(halo);

  function filtered() {
    const items = [];
    shop.rooms.forEach((entry) => {
      if (room !== "all" && entry.id !== room) return;
      entry.items.forEach((item) => {
        if (shop.matches(item, search)) items.push(item);
      });
    });
    return items;
  }

  function mod(value, count) {
    return ((value % count) + count) % count;
  }

  function shortest(index, origin, count) {
    let delta = index - origin;
    delta = mod(delta, count);
    if (delta > count / 2) delta -= count;
    return delta;
  }

  function pad(value) {
    return String(value).padStart(3, "0");
  }

  function presenceFor(distance, span) {
    const t = Math.min(1, Math.max(0, distance / span));
    const eased = t * t * (3 - 2 * t);
    return Math.pow(1 - eased, 2.4);
  }

  function ensure() {
    const keep = new Set(list.map((item) => item.sku));
    nodes.forEach((node, sku) => {
      if (!keep.has(sku)) {
        node.remove();
        nodes.delete(sku);
      }
    });
    list.forEach((item) => {
      const existing = nodes.get(item.sku);
      if (existing) {
        if (!existing.isConnected) orbit.append(existing);
        return;
      }
      const button = document.createElement("button");
      button.type = "button";
      button.className = "jewel";
      button.dataset.sku = item.sku;
      const img = document.createElement("img");
      img.alt = item.name;
      img.draggable = false;
      button.hidden = true;
      button.append(img);
      orbit.append(button);
      nodes.set(item.sku, button);
    });
  }

  function showCaption(index) {
    const item = list[index];
    if (!item) {
      document.getElementById("cap-name").textContent = "Nothing matches";
      document.getElementById("cap-meta").textContent = "";
      document.getElementById("cap-add").disabled = true;
      return;
    }
    document.getElementById("cap-index").textContent = pad(index + 1);
    document.getElementById("cap-of").textContent = "of " + pad(list.length);
    document.getElementById("cap-kicker").textContent = item.roomLabel;
    document.getElementById("cap-name").textContent = item.name;
    document.getElementById("cap-meta").textContent = [item.line, shop.money(item.price) || "See Festool"].filter(Boolean).join(" · ");
    document.getElementById("cap-add").disabled = false;
    document.getElementById("cap-link").href = item.href;
  }

  function paintScrub() {
    const scrubber = document.getElementById("scrubber");
    const scrub = document.getElementById("scrub");
    if (!scrubber || !list.length || scrubbing) return;
    const fraction = mod(focus, list.length) / list.length;
    scrubber.value = String(Math.round(fraction * Number(scrubber.max)));
    scrubber.setAttribute("aria-valuemax", String(list.length));
    scrubber.setAttribute("aria-valuetext", (mod(Math.round(focus), list.length) + 1) + " of " + list.length);
  }

  function bring(index) {
    if (!list.length) return;
    const delta = shortest(index, focus, list.length);
    seek = { from: focus, to: focus + delta, t: 0 };
    velocity = 0;
    glide = 0;
    idle = 0;
  }

  function paintHalo(best, bestAbs) {
    const item = list[best];
    const node = item && nodes.get(item.sku);
    const arrival = Math.max(0, Math.min(1, 1 - bestAbs / 0.85));
    const glow = arrival * arrival * (3 - 2 * arrival);
    if (!node || node.hidden || glow < 0.02) {
      halo.style.opacity = "0";
      return;
    }
    const src = node.querySelector("img").getAttribute("src");
    if (src && haloImg.getAttribute("src") !== src) haloImg.src = src;
    halo.style.width = node.style.width;
    halo.style.height = node.style.height;
    halo.style.transform = node.style.transform;
    halo.style.opacity = (glow * 0.55).toFixed(3);
  }

  function frame() {
    requestAnimationFrame(frame);
    if (!list.length) return;
    const count = list.length;
    if (seek) {
      seek.t = Math.min(1, seek.t + (reduce ? 1 : 0.05));
      const eased = 1 - Math.pow(1 - seek.t, 3.4);
      focus = seek.from + (seek.to - seek.from) * eased;
      if (seek.t >= 1) {
        focus = seek.to;
        seek = null;
      }
    } else if (wheeling) {
      idle = 0;
      velocity = 0;
      glide = 0;
    } else if (Math.abs(wheelV) > 0.0008) {
      focus += wheelV;
      wheelV *= 0.955;
      idle = 0;
      velocity = 0;
      glide = 0;
    } else if (!dragging && !scrubbing) {
      wheelV = 0;
      idle += 1;
      const drift = idle > 90 ? baseVelocity : 0;
      velocity += (drift - velocity) * 0.04;
      focus += velocity + glide;
      glide *= 0.94;
    }

    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const grouped = room !== "all";
    const windowSize = grouped
      ? Math.min(count, width < 720 ? 5 : 9)
      : (count < 8 ? count : (width < 720 ? 3 : 5));
    const spread = grouped
      ? (count <= windowSize ? Math.min(1.15, (Math.PI * 0.85) / Math.max(count - 1, 1)) : 0.78)
      : (count < 6 ? Math.PI / Math.max(count, 1) : 0.62);
    const radius = Math.min(width * (grouped ? 0.46 : 0.4), grouped ? 820 : 640);
    const maxH = height * (width < 720 ? 0.46 : 0.56);
    const widthBudget = grouped
      ? width * Math.min(0.18, 0.62 / Math.max(windowSize, 2))
      : width * 0.3;
    let best = 0;
    let bestAbs = Infinity;

    list.forEach((item, index) => {
      const node = nodes.get(item.sku);
      if (!node) return;
      const delta = shortest(index, focus, count);
      const abs = Math.abs(delta);
      if (abs < bestAbs) {
        bestAbs = abs;
        best = index;
      }
      const img = node.querySelector("img");
      if (abs < windowSize + 1.5 && !img.getAttribute("src")) img.src = item.src;
      const presence = abs >= windowSize ? 0 : presenceFor(abs, windowSize);
      if (presence === 0) {
        node.hidden = true;
        return;
      }
      node.hidden = false;
      const angle = delta * spread;
      const depth = Math.cos(Math.max(-1.2, Math.min(1.2, angle)));
      const x = Math.sin(angle) * radius;
      const y = (1 - depth) * 26;
      const fit = Math.min(maxH / (item.h || 1), widthBudget / (item.w || 1));
      const scale = grouped
        ? 0.42 + ((depth + 1) / 2) * 0.58
        : 0.22 + ((depth + 1) / 2) * 0.78;
      node.style.width = Math.round((item.w || 1) * fit) + "px";
      node.style.height = Math.round((item.h || 1) * fit) + "px";
      node.style.transform = "translate(-50%, -50%) translate(" + x.toFixed(1) + "px, " + y.toFixed(1) + "px) scale(" + scale.toFixed(3) + ") rotate(" + (delta * -6).toFixed(2) + "deg)";
      node.style.zIndex = String(100 + Math.round((1 - abs / windowSize) * 80));
      node.style.opacity = presence.toFixed(3);
      img.style.filter = "drop-shadow(0 " + (18 + depth * 10).toFixed(0) + "px 28px rgba(20,20,20," + (0.08 + depth * 0.12).toFixed(3) + "))";
    });

    paintHalo(best, bestAbs);
    if (best !== front) {
      front = best;
      showCaption(best);
    }
    paintScrub();
  }

  function reset(keepSku) {
    list = filtered();
    ensure();
    const index = keepSku ? list.findIndex((item) => item.sku === keepSku) : list.findIndex((item) => item.sku === "577991");
    focus = index >= 0 ? index : 0;
    front = -1;
    seek = null;
    velocity = 0;
    showCaption(list.length ? Math.round(mod(focus, list.length)) : 0);
  }

  shop.renderChips((id) => {
    room = id;
    reset();
  });
  reset("577991");
  requestAnimationFrame(frame);

  document.getElementById("prev").addEventListener("click", () => bring(Math.round(focus) - 1));
  document.getElementById("next").addEventListener("click", () => bring(Math.round(focus) + 1));
  document.getElementById("cap-add").addEventListener("click", () => {
    const item = list[mod(Math.round(focus), list.length)];
    if (!item) return;
    shop.add(item.sku, 1);
    document.getElementById("cap-add").textContent = "Added";
    window.setTimeout(() => {
      document.getElementById("cap-add").textContent = "Add to cart";
    }, 900);
  });

  function openPressed() {
    if (!pressSku || moved > 14) return;
    const index = list.findIndex((item) => item.sku === pressSku);
    pressSku = "";
    glide = 0;
    if (index >= 0) shop.open(list[index]);
  }

  const scrubber = document.getElementById("scrubber");
  scrubber.addEventListener("pointerdown", () => {
    scrubbing = true;
    seek = null;
    velocity = 0;
    glide = 0;
  });
  scrubber.addEventListener("input", () => {
    if (!list.length) return;
    focus = (Number(scrubber.value) / Number(scrubber.max)) * list.length;
    seek = null;
  });
  window.addEventListener("pointerup", () => { scrubbing = false; });

  function trackpadWheel(event) {
    if (event.ctrlKey) return false;
    if (event.deltaMode !== 0) return false;
    const size = Math.max(Math.abs(event.deltaX), Math.abs(event.deltaY));
    if (size === 0) return false;
    if (size < 48) return true;
    return !Number.isInteger(event.deltaY) || !Number.isInteger(event.deltaX);
  }

  stage.addEventListener("wheel", (event) => {
    if (!list.length || event.target.closest(".scrub")) return;
    if (hint) hint.classList.add("is-gone");
    if (!trackpadWheel(event)) {
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
      const delta = (event.deltaY || event.deltaX) * unit;
      if (Math.abs(delta) < 1) return;
      wheelV = 0;
      wheeling = false;
      bring(Math.round(focus) + (delta > 0 ? 1 : -1));
      return;
    }
    event.preventDefault();
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    const now = performance.now();
    const gap = Math.max(8, now - (trackpadWheel.last || now));
    trackpadWheel.last = now;
    const step = delta / 340;
    seek = null;
    dragging = false;
    velocity = 0;
    glide = 0;
    idle = 0;
    focus += step;
    const perFrame = step * (16 / gap);
    wheelV = Math.max(-0.16, Math.min(0.16, wheelV * 0.35 + perFrame * 0.85));
    wheeling = true;
    window.clearTimeout(wheelTimer);
    wheelTimer = window.setTimeout(() => { wheeling = false; }, 90);
  }, { passive: false });

  stage.addEventListener("pointerdown", (event) => {
    if (event.target.closest(".nudge, .caption, .scrub")) return;
    dragging = true;
    lastX = event.clientX;
    moved = 0;
    seek = null;
    velocity = 0;
    wheelV = 0;
    wheeling = false;
    idle = 0;
    if (hint) hint.classList.add("is-gone");
    const jewel = event.target.closest(".jewel");
    pressSku = jewel ? jewel.dataset.sku : "";
    try { stage.setPointerCapture(event.pointerId); } catch (err) { /* already released */ }
  });
  stage.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    lastX = event.clientX;
    moved += Math.abs(dx);
    focus -= dx / 220;
  });
  stage.addEventListener("pointerup", (event) => {
    if (!dragging) return;
    dragging = false;
    glide = -(event.clientX - lastX) / 220;
    openPressed();
  });
  stage.addEventListener("pointercancel", () => {
    dragging = false;
    pressSku = "";
  });

  if (query) {
    query.addEventListener("input", () => {
      search = query.value.trim();
      reset();
    });
  }

  stage.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") bring(Math.round(focus) - 1);
    else if (event.key === "ArrowRight") bring(Math.round(focus) + 1);
    else if (event.key === "Enter") {
      const item = list[mod(Math.round(focus), list.length || 1)];
      if (item) shop.open(item);
    } else return;
    event.preventDefault();
  });
})();

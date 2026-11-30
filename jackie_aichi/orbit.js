const pieces = (Array.isArray(window.NECKLACES) ? window.NECKLACES : []).map((piece) => ({
  ...piece,
  stones: piece.stones || [],
  metals: piece.metals || [],
  lengths: piece.lengths || [],
  ext: piece.ext || 0,
  group: piece.group || null,
  listed: piece.listed !== false,
}));
pieces.forEach((piece) => {
  piece.search = [piece.title].concat(piece.stones).join(" ").toLowerCase();
});
const byHandle = new Map(pieces.map((piece) => [piece.handle, piece]));
const stage = document.getElementById("stage");
const orbit = document.getElementById("orbit");
const caption = document.getElementById("caption");
const hint = document.getElementById("hint");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const finder = document.getElementById("finder");
const query = document.getElementById("query");
const finderCount = document.getElementById("finder-count");
const findButton = document.getElementById("find");

const look = document.getElementById("look");
const lookImg = document.getElementById("look-img");
const loupe = document.getElementById("loupe");

let list = pieces;
let focus = 0;
let velocity = reduce ? 0 : 0.0016;
const baseVelocity = velocity;
let dragging = false;
let lastX = 0;
let moved = 0;
let glide = 0;
let seek = null;
let front = -1;
let looking = false;
let idle = 0;
let scrubbing = false;
let pointer = { x: 0, y: 0 };

const scrub = document.getElementById("scrub");
const scrubber = document.getElementById("scrubber");

const nodes = new Map();

const lamp = document.createElement("div");
lamp.className = "lamp";
lamp.setAttribute("aria-hidden", "true");
stage.appendChild(lamp);

const halo = document.createElement("div");
halo.className = "halo";
halo.setAttribute("aria-hidden", "true");
const haloImg = document.createElement("img");
haloImg.alt = "";
haloImg.draggable = false;
halo.appendChild(haloImg);
orbit.appendChild(halo);

function paintHalo(best, bestAbs) {
  const piece = list[best];
  const node = piece && nodes.get(piece.handle);
  const arrival = Math.max(0, Math.min(1, 1 - bestAbs / 0.85));
  const glow = arrival * arrival * (3 - 2 * arrival);
  if (!node || node.hidden || glow < 0.02) {
    halo.style.opacity = "0";
    lamp.style.opacity = "0";
    return;
  }
  const src = node.querySelector("img").getAttribute("src");
  if (src && haloImg.getAttribute("src") !== src) haloImg.src = src;
  halo.style.width = node.style.width;
  halo.style.height = node.style.height;
  halo.style.transform = node.style.transform + " scale(1.14)";
  halo.style.zIndex = String(Math.max(1, Number(node.style.zIndex) - 1));
  halo.style.opacity = glow.toFixed(3);
  const stageRect = stage.getBoundingClientRect();
  const rect = node.getBoundingClientRect();
  const x = ((rect.left + rect.width / 2 - stageRect.left) / stageRect.width) * 100;
  const y = ((rect.top + rect.height * 0.62 - stageRect.top) / stageRect.height) * 100;
  lamp.style.setProperty("--x", x.toFixed(1) + "%");
  lamp.style.setProperty("--y", y.toFixed(1) + "%");
  lamp.style.opacity = glow.toFixed(3);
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

function money(value) {
  const amount = Number(value) || 0;
  const hasCents = Math.round(amount * 100) % 100 !== 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(amount);
}

function srcFor(piece) {
  return "images/web/" + piece.handle + ".webp";
}

function thumbFor(piece) {
  return "images/thumb/" + piece.handle + ".webp";
}

function shopUrl(piece) {
  return "https://jacquieaiche.com/products/" + piece.handle;
}

function searchUrl(piece) {
  return "https://jacquieaiche.com/search?type=product&q=" + encodeURIComponent(piece.title);
}

// Listed pieces go to their page on jacquieaiche.com. The few the shop no longer
// publishes still land on her search, so the buy link never dead-ends.
function buyUrl(piece) {
  return piece.listed ? shopUrl(piece) : searchUrl(piece);
}

function linkTo(anchor, piece) {
  if (!anchor) return;
  anchor.href = buyUrl(piece);
  anchor.textContent = piece.listed ? "View the piece" : "Find it on Jacquie Aiche";
  anchor.classList.remove("is-off");
}

function setShopLinks(piece) {
  ["cap-link", "bar-link", "dock-link"].forEach((id) => {
    const anchor = document.getElementById(id);
    if (!anchor) return;
    if (!piece) {
      anchor.removeAttribute("href");
      anchor.textContent = "View the piece";
      anchor.classList.add("is-off");
      return;
    }
    linkTo(anchor, piece);
  });
}

function liftVeil() {
  const veil = document.getElementById("veil");
  if (!veil || veil.classList.contains("is-gone")) return;
  veil.classList.add("is-gone");
  stage.removeAttribute("aria-busy");
}

function ensureNodes() {
  const keep = new Set(list.map((piece) => piece.handle));
  nodes.forEach((node, handle) => {
    if (!keep.has(handle)) node.remove();
  });
  list.forEach((piece) => {
    const made = nodes.get(piece.handle);
    if (made) {
      // Narrowing takes a piece off the stage; widening has to hang it back up.
      if (!made.isConnected) {
        made.hidden = true;
        orbit.appendChild(made);
      }
      return;
    }
    const button = document.createElement("button");
    button.className = "jewel";
    button.type = "button";
    button.dataset.handle = piece.handle;
    const img = document.createElement("img");
    img.alt = piece.title;
    img.draggable = false;
    button.hidden = true;
    button.appendChild(img);
    orbit.appendChild(button);
    nodes.set(piece.handle, button);
  });
}

function pad(value) {
  return String(value).padStart(3, "0");
}

function presenceFor(distance, span) {
  const t = Math.min(1, Math.max(0, distance / span));
  const eased = t * t * (3 - 2 * t);
  return Math.pow(1 - eased, 2.4);
}

let captionTimer = 0;
let lastCaptionAt = 0;
let shown = null;

function showCaption(index) {
  const piece = list[index];
  if (!piece) return;
  const count = list.length;
  const now = performance.now();
  const quick = now - lastCaptionAt < 420;
  lastCaptionAt = now;
  window.clearTimeout(captionTimer);
  const apply = () => {
    document.getElementById("cap-index").textContent = pad(index + 1);
    document.getElementById("cap-of").textContent = "of " + pad(count);
    document.getElementById("cap-name").textContent = piece.title;
    document.getElementById("cap-type").textContent = piece.type || "Necklace";
    document.getElementById("cap-price").textContent = money(piece.price);
    document.getElementById("cap-ready").textContent = piece.ready ? "Ready to ship" : "";
    setShopLinks(piece);
    caption.classList.remove("is-swapping");
    caption.classList.remove("is-empty");
    shown = piece;
    document.dispatchEvent(new CustomEvent("orbit:front", { detail: piece }));
  };
  if (quick || reduce) {
    apply();
    return;
  }
  caption.classList.add("is-swapping");
  captionTimer = window.setTimeout(apply, 140);
}

function paintScrub() {
  if (!scrubber || !list.length || scrubbing) return;
  const count = list.length;
  const cycle = mod(focus, count);
  const fraction = cycle / count;
  scrubber.value = String(Math.round(fraction * Number(scrubber.max)));
  scrub.style.setProperty("--p", (fraction * 100).toFixed(3) + "%");
  const place = mod(Math.round(cycle), count) + 1;
  scrubber.setAttribute("aria-valuemax", String(count));
  scrubber.setAttribute("aria-valuetext", place + " of " + count);
}

// Landmarks under the track. The shop keeps families together (crystals, thunderbirds,
// inlay), so the track is labelled where each long run begins.
const marks = document.getElementById("marks");
const THUMB = 13;
let sections = [];
let markPlace = -1;

function findRuns() {
  const runs = [];
  list.forEach((piece, index) => {
    if (!piece.group) return;
    // A stray piece or two inside a family does not end it.
    const open = runs.find((run) => run.name === piece.group && index - run.end <= 4);
    if (open) {
      open.end = index;
      open.size += 1;
    } else {
      runs.push({ name: piece.group, start: index, end: index, size: 1 });
    }
  });
  return runs;
}

function renderMarks() {
  marks.textContent = "";
  sections = [];
  markPlace = -1;
  const count = list.length;
  const width = marks.clientWidth;
  if (count < 24 || !width) return;
  const floor = Math.max(5, Math.round(count * 0.02));
  const taken = [];
  findRuns()
    .filter((run) => run.size >= floor)
    .sort((a, b) => b.size - a.size)
    .forEach((run) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "landmark";
      button.textContent = run.name;
      button.setAttribute("aria-label", "Jump to " + run.name);
      marks.appendChild(button);
      const x = THUMB / 2 + (width - THUMB) * (run.start / count);
      const span = button.offsetWidth;
      const flipped = x + span > width;
      const from = flipped ? x - span : x;
      const crowded = taken.some((box) => from < box[1] + 14 && from + span > box[0] - 14);
      if (from < 0 || crowded) {
        button.remove();
        return;
      }
      taken.push([from, from + span]);
      button.style.left = x.toFixed(1) + "px";
      button.classList.toggle("is-flipped", flipped);
      button.addEventListener("click", () => {
        bring(run.start, 0.035);
        hint.classList.add("is-gone");
      });
      sections.push({ start: run.start, end: run.end, el: button });
    });
}

function paintMark() {
  const count = list.length;
  if (!count) return;
  const place = mod(Math.round(focus), count);
  if (place === markPlace) return;
  markPlace = place;
  sections.forEach((section) => {
    section.el.classList.toggle("is-here", place >= section.start && place <= section.end);
  });
}

function scrubTo() {
  const count = list.length;
  if (!count) return;
  const fraction = Number(scrubber.value) / Number(scrubber.max);
  focus = fraction * count;
  seek = null;
  glide = 0;
  velocity = 0;
  idle = 0;
  scrub.style.setProperty("--p", (fraction * 100).toFixed(3) + "%");
}

function beginScrub() {
  scrubbing = true;
  scrub.classList.add("is-scrubbing");
  seek = null;
  glide = 0;
  velocity = 0;
  idle = 0;
  hint.classList.add("is-gone");
}

function endScrub() {
  if (!scrubbing) return;
  scrubbing = false;
  scrub.classList.remove("is-scrubbing");
  idle = 0;
}

function bring(index, speed, ease) {
  if (!list.length) return;
  const delta = shortest(index, focus, list.length);
  seek = {
    from: focus,
    to: focus + delta,
    t: 0,
    speed: speed || 0.06,
    ease: ease || "soft",
  };
  velocity = 0;
  glide = 0;
  idle = 0;
}

function seekCurve(t, ease) {
  const power = ease === "burst" ? 3.2 : 4;
  return 1 - Math.pow(1 - t, power);
}

function openLook(piece) {
  lookImg.src = srcFor(piece);
  lookImg.alt = piece.title;
  document.getElementById("look-kicker").textContent = money(piece.price);
  document.getElementById("look-name").textContent = piece.title;
  const buy = document.getElementById("look-link");
  linkTo(buy, piece);
  if (piece.listed) buy.textContent = "Buy the piece";
  document.getElementById("look-note").textContent = "";
  paintAdd(piece);
  loupe.hidden = true;
  looking = true;
  look.showModal();
}

const hitCanvas = document.createElement("canvas");
hitCanvas.width = 1;
hitCanvas.height = 1;
const hitCtx = hitCanvas.getContext("2d", { willReadFrequently: true });

function jewelCoversPoint(jewel, x, y) {
  const img = jewel.querySelector("img");
  if (!img || !img.complete || !img.naturalWidth) return false;
  const rect = img.getBoundingClientRect();
  const u = (x - rect.left) / rect.width;
  const v = (y - rect.top) / rect.height;
  if (u < 0 || v < 0 || u > 1 || v > 1) return false;
  const sx = Math.min(img.naturalWidth - 1, Math.max(0, Math.floor(u * img.naturalWidth)));
  const sy = Math.min(img.naturalHeight - 1, Math.max(0, Math.floor(v * img.naturalHeight)));
  hitCtx.clearRect(0, 0, 1, 1);
  try {
    hitCtx.drawImage(img, sx, sy, 1, 1, 0, 0, 1, 1);
  } catch (err) {
    return false;
  }
  return hitCtx.getImageData(0, 0, 1, 1).data[3] > 28;
}

function jewelUnderPoint(x, y) {
  const seen = new Set();
  for (const el of document.elementsFromPoint(x, y)) {
    const jewel = el.closest ? el.closest(".jewel") : null;
    if (!jewel || jewel.hidden || seen.has(jewel)) continue;
    seen.add(jewel);
    if (jewelCoversPoint(jewel, x, y)) return jewel;
  }
  return null;
}

function onJewel(piece) {
  const index = list.indexOf(piece);
  if (index < 0) return;
  const delta = shortest(index, focus, list.length);
  if (Math.abs(delta) >= 0.35) bring(index, 0.026, "burst");
  hint.classList.add("is-gone");
  openLook(piece);
}

function placeLoupe(event) {
  const rect = lookImg.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
    loupe.hidden = true;
    return;
  }
  const zoom = 2.6;
  const lift = event.pointerType === "touch" ? -120 : 0;
  loupe.hidden = false;
  loupe.style.left = event.clientX + "px";
  loupe.style.top = (event.clientY + lift) + "px";
  loupe.style.transform = "translate(-50%, -50%)";
  loupe.style.backgroundImage = "url(\"" + lookImg.currentSrc + "\")";
  loupe.style.backgroundSize = (rect.width * zoom) + "px " + (rect.height * zoom) + "px";
  loupe.style.backgroundPosition = (-(x * zoom - 84)) + "px " + (-(y * zoom - 84)) + "px";
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!list.length || looking) return;

  const count = list.length;
  if (seek) {
    seek.t = Math.min(1, seek.t + (reduce ? 1 : (seek.speed || 0.06)));
    const eased = seekCurve(seek.t, seek.ease);
    focus = seek.from + (seek.to - seek.from) * eased;
    if (seek.t >= 1) {
      focus = seek.to;
      seek = null;
    }
  } else if (!dragging && !scrubbing) {
    idle += 1;
    const drift = idle > 90 ? baseVelocity : 0;
    velocity += (drift - velocity) * 0.04;
    focus += velocity + glide;
    glide *= 0.94;
  }

  const width = stage.clientWidth;
  const height = stage.clientHeight;
  const radius = Math.min(width * 0.34, 430);
  const spread = count < 6 ? Math.PI / Math.max(count, 1) : 0.46;
  const windowSize = count < 8 ? count : (width < 720 ? 4 : 7);
  const maxH = height * (width < 720 ? 0.72 : 0.84);
  let best = 0;
  let bestAbs = Infinity;

  list.forEach((piece, index) => {
    const node = nodes.get(piece.handle);
    const delta = shortest(index, focus, count);
    const abs = Math.abs(delta);
    if (abs < bestAbs) {
      bestAbs = abs;
      best = index;
    }
    const img = node.querySelector("img");
    if (abs < windowSize + 2 && !img.getAttribute("src")) {
      img.onload = liftVeil;
      img.onerror = liftVeil;
      img.src = srcFor(piece);
      if (img.complete) liftVeil();
    }
    const presence = abs >= windowSize ? 0 : presenceFor(abs, windowSize);
    if (presence === 0) {
      node.hidden = true;
      node.style.opacity = "0";
      return;
    }
    node.hidden = false;

    const angle = delta * spread;
    const depth = Math.cos(Math.max(-1.2, Math.min(1.2, angle)));
    const x = Math.sin(angle) * radius + pointer.x;
    const bob = reduce ? 0 : Math.sin(now / 1100 + index) * (4 + depth * 5);
    const y = (1 - depth) * 28 + bob + pointer.y * 0.4;
    const fit = Math.min(maxH / piece.h, (width * 0.5) / piece.w);
    const base = Math.max(fit, 0.0001);
    node.style.width = Math.round(piece.w * base) + "px";
    node.style.height = Math.round(piece.h * base) + "px";
    const scale = 0.42 + ((depth + 1) / 2) * 0.58;
    const forward = Math.max(0, Math.min(1, (depth + 1) / 2));
    const sway = reduce ? 0 : Math.sin(now / 1400 + index * 0.7) * 1.1 * forward;
    node.style.transform =
      "translate(-50%, -50%) translate(" + x.toFixed(1) + "px, " + y.toFixed(1) + "px) scale(" +
      scale.toFixed(3) + ") rotate(" + (delta * -7 + sway).toFixed(2) + "deg)";
    node.style.zIndex = String(100 + Math.round((1 - abs / windowSize) * 80));
    node.style.opacity = presence.toFixed(3);
    node.style.pointerEvents = "auto";
    const shadow = (0.04 + forward * 0.16) * presence;
    const rim = Math.max(0, 1 - abs / 0.55);
    let filter =
      "drop-shadow(0 " + (14 + forward * 10).toFixed(1) + "px " + (30 + forward * 18).toFixed(1) +
      "px rgba(25, 25, 25, " + (shadow * 0.4).toFixed(3) + "))";
    if (rim > 0.04) {
      filter +=
        " drop-shadow(0 0 " + (18 + rim * 16).toFixed(1) + "px rgba(255, 255, 255, " + (0.9 * rim).toFixed(3) + "))" +
        " drop-shadow(0 0 " + (46 + rim * 30).toFixed(1) + "px rgba(255, 255, 255, " + (0.55 * rim).toFixed(3) + "))";
    }
    img.style.filter = filter;
    node.classList.toggle("is-front", abs < 0.35);
  });

  paintHalo(best, bestAbs);

  if (best !== front) {
    front = best;
    showCaption(best);
  }
  paintScrub();
  paintMark();
}

scrubber.addEventListener("pointerdown", beginScrub);
scrubber.addEventListener("input", () => {
  beginScrub();
  scrubTo();
});
scrubber.addEventListener("change", endScrub);
window.addEventListener("pointerup", endScrub);
window.addEventListener("pointercancel", endScrub);

stage.addEventListener("pointerdown", (event) => {
  if (event.target.closest(".nudge") || event.target.closest(".scrub")) return;
  dragging = true;
  lastX = event.clientX;
  moved = 0;
  seek = null;
  velocity = 0;
  idle = 0;
  try { stage.setPointerCapture(event.pointerId); } catch (err) { /* already released */ }
  hint.classList.add("is-gone");
});

stage.addEventListener("pointermove", (event) => {
  pointer.x = (event.clientX / window.innerWidth - 0.5) * 14;
  pointer.y = (event.clientY / window.innerHeight - 0.5) * 8;
  if (!dragging) return;
  const dx = event.clientX - lastX;
  lastX = event.clientX;
  moved += Math.abs(dx);
  focus += dx * 0.0048;
  glide = dx * 0.00042;
});

function endDrag(event) {
  const travel = moved;
  dragging = false;
  if (!event || travel > 8 || event.type === "pointercancel") return;
  const jewel = jewelUnderPoint(event.clientX, event.clientY);
  if (!jewel) return;
  const piece = list.find((item) => item.handle === jewel.dataset.handle);
  if (piece) onJewel(piece);
}

stage.addEventListener("pointerup", endDrag);
stage.addEventListener("pointercancel", endDrag);

stage.addEventListener("wheel", (event) => {
  event.preventDefault();
  seek = null;
  idle = 0;
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  focus += delta * 0.0016;
  glide = delta * 0.00012;
  hint.classList.add("is-gone");
}, { passive: false });

stage.addEventListener("keydown", (event) => {
  if (!list.length) return;
  if (event.key === "ArrowRight") bring(mod(Math.round(focus) + 1, list.length));
  if (event.key === "ArrowLeft") bring(mod(Math.round(focus) - 1, list.length));
  if (event.key === "Enter" && front >= 0) openLook(list[front]);
});

document.getElementById("prev").addEventListener("click", (event) => {
  event.stopPropagation();
  if (!list.length) return;
  bring(mod(Math.round(focus) - 1, list.length));
});

document.getElementById("next").addEventListener("click", (event) => {
  event.stopPropagation();
  if (!list.length) return;
  bring(mod(Math.round(focus) + 1, list.length));
});

findButton.addEventListener("click", () => {
  const open = finder.hidden;
  finder.hidden = !open;
  findButton.setAttribute("aria-expanded", String(open));
  if (open) query.focus();
});

// Narrowing. Chips in one group widen each other (opal or turquoise);
// groups narrow each other (opal, and under $5,000, and ready to ship).
const PRICE_BANDS = [
  { id: "under-2500", label: "Under $2,500", test: (price) => price < 2500 },
  { id: "2500-5000", label: "$2,500 – $5,000", test: (price) => price >= 2500 && price < 5000 },
  { id: "5000-10000", label: "$5,000 – $10,000", test: (price) => price >= 5000 && price < 10000 },
  { id: "over-10000", label: "Over $10,000", test: (price) => price >= 10000 },
];
const METAL_ORDER = ["Yellow gold", "Rose gold", "White gold", "Silver"];
const STONE_FLOOR = 8;

function tally(key) {
  const counts = new Map();
  pieces.forEach((piece) => piece[key].forEach((name) => counts.set(name, (counts.get(name) || 0) + 1)));
  return counts;
}

const stoneCounts = tally("stones");
const metalCounts = tally("metals");
const chipsFor = {
  stone: Array.from(stoneCounts.keys())
    .filter((name) => stoneCounts.get(name) >= STONE_FLOOR)
    .sort((a, b) => stoneCounts.get(b) - stoneCounts.get(a))
    .map((name) => ({ id: name, label: name })),
  metal: METAL_ORDER.filter((name) => metalCounts.has(name)).map((name) => ({ id: name, label: name })),
  price: PRICE_BANDS,
};

const chosen = { stone: new Set(), metal: new Set(), price: new Set() };
let readyOnly = false;
let shared = null;
let term = "";
let openGroup = "stone";

const siftTabs = document.getElementById("sift-tabs");
const siftChips = document.getElementById("sift-chips");
const siftRail = siftChips.parentElement;
const siftBack = document.getElementById("sift-back");
const siftOn = document.getElementById("sift-on");
const chipReady = document.getElementById("chip-ready");
const chipShared = document.getElementById("chip-shared");
const siftClear = document.getElementById("sift-clear");

function has(piece, group, id) {
  if (group === "stone") return piece.stones.includes(id);
  if (group === "metal") return piece.metals.includes(id);
  const band = PRICE_BANDS.find((item) => item.id === id);
  return Boolean(band) && band.test(piece.price);
}

// skip leaves one group out, so a chip can show how many it would give.
function passes(piece, skip) {
  if (term && !piece.search.includes(term)) return false;
  if (shared && !shared.has(piece.handle)) return false;
  if (readyOnly && skip !== "ready" && !piece.ready) return false;
  return Object.keys(chosen).every((group) => {
    if (group === skip || !chosen[group].size) return true;
    return Array.from(chosen[group]).some((id) => has(piece, group, id));
  });
}

function paintRail() {
  const room = siftChips.scrollWidth - siftChips.clientWidth;
  const back = siftChips.scrollLeft > 4;
  const on = room - siftChips.scrollLeft > 4;
  siftBack.hidden = !back;
  siftOn.hidden = !on;
  siftRail.classList.toggle("has-back", back);
  siftRail.classList.toggle("has-on", on);
}

function pageRail(direction) {
  siftChips.scrollBy({
    left: direction * siftChips.clientWidth * 0.75,
    behavior: reduce ? "auto" : "smooth",
  });
}

function renderSift() {
  const scroll = siftChips.scrollLeft;
  siftChips.textContent = "";
  chipsFor[openGroup].forEach((chip) => {
    const on = chosen[openGroup].has(chip.id);
    const count = pieces.filter((piece) => passes(piece, openGroup) && has(piece, openGroup, chip.id)).length;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip";
    button.dataset.id = chip.id;
    button.setAttribute("aria-pressed", String(on));
    button.disabled = !on && count === 0;
    const number = document.createElement("span");
    number.className = "chip-n";
    number.textContent = String(count);
    button.append(chip.label + " ", number);
    siftChips.appendChild(button);
  });
  siftChips.scrollLeft = scroll;

  siftTabs.querySelectorAll(".sift-tab").forEach((tab) => {
    const group = tab.dataset.group;
    tab.setAttribute("aria-pressed", String(group === openGroup));
    tab.dataset.n = chosen[group].size ? String(chosen[group].size) : "";
  });

  const readyCount = pieces.filter((piece) => passes(piece, "ready") && piece.ready).length;
  document.getElementById("chip-ready-n").textContent = String(readyCount);
  chipReady.setAttribute("aria-pressed", String(readyOnly));
  chipReady.disabled = !readyOnly && readyCount === 0;

  chipShared.hidden = !shared;
  if (shared) document.getElementById("chip-shared-n").textContent = String(shared.size);

  const narrowed = readyOnly || Boolean(shared) || Object.keys(chosen).some((group) => chosen[group].size);
  siftClear.hidden = !narrowed;
  paintRail();
}

function applyFilters() {
  term = query.value.trim().toLowerCase();
  list = pieces.filter((piece) => passes(piece, null));
  finderCount.textContent = term ? list.length + (list.length === 1 ? " piece" : " pieces") : "";
  focus = 0;
  front = -1;
  seek = null;
  glide = 0;
  ensureNodes();
  renderSift();
  renderMarks();
  if (!list.length) {
    window.clearTimeout(captionTimer);
    document.getElementById("cap-index").textContent = pad(0);
    document.getElementById("cap-of").textContent = "of " + pad(0);
    document.getElementById("cap-name").textContent = "Nothing matches that.";
    document.getElementById("cap-type").textContent = "";
    document.getElementById("cap-price").textContent = "";
    document.getElementById("cap-ready").textContent = "";
    caption.classList.remove("is-swapping");
    caption.classList.add("is-empty");
    halo.style.opacity = "0";
    lamp.style.opacity = "0";
    shown = null;
    setShopLinks(null);
    document.dispatchEvent(new CustomEvent("orbit:front", { detail: null }));
  }
}

function dropShared() {
  shared = null;
  if (/saved=/.test(window.location.hash)) {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  }
}

function clearFilters() {
  Object.keys(chosen).forEach((group) => chosen[group].clear());
  readyOnly = false;
  dropShared();
  query.value = "";
  applyFilters();
}

function readShared() {
  const hit = /(?:^#|&)saved=([^&]+)/.exec(window.location.hash);
  if (!hit) return null;
  const handles = decodeURIComponent(hit[1]).split(",").filter((handle) => byHandle.has(handle));
  return handles.length ? new Set(handles) : null;
}

siftTabs.addEventListener("click", (event) => {
  const tab = event.target.closest(".sift-tab");
  if (!tab) return;
  openGroup = tab.dataset.group;
  siftChips.scrollLeft = 0;
  renderSift();
});

siftChips.addEventListener("click", (event) => {
  const chip = event.target.closest(".chip");
  if (!chip || chip.disabled) return;
  const set = chosen[openGroup];
  if (set.has(chip.dataset.id)) set.delete(chip.dataset.id);
  else set.add(chip.dataset.id);
  applyFilters();
  hint.classList.add("is-gone");
});

// A mouse wheel only scrolls down; turn it sideways along the chips.
siftChips.addEventListener("wheel", (event) => {
  if (siftChips.scrollWidth <= siftChips.clientWidth) return;
  if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
  event.preventDefault();
  siftChips.scrollLeft += event.deltaY;
}, { passive: false });

siftChips.addEventListener("scroll", paintRail, { passive: true });
siftBack.addEventListener("click", () => pageRail(-1));
siftOn.addEventListener("click", () => pageRail(1));

chipReady.addEventListener("click", () => {
  readyOnly = !readyOnly;
  applyFilters();
});

chipShared.addEventListener("click", () => {
  dropShared();
  applyFilters();
});

siftClear.addEventListener("click", clearFilters);

window.addEventListener("hashchange", () => {
  shared = readShared();
  applyFilters();
});

query.addEventListener("input", applyFilters);
finder.addEventListener("submit", (event) => event.preventDefault());

window.addEventListener("keydown", (event) => {
  if (event.key === "/" && document.activeElement !== query) {
    event.preventDefault();
    finder.hidden = false;
    findButton.setAttribute("aria-expanded", "true");
    query.focus();
  }
  if (event.key === "Escape" && !finder.hidden && !looking) {
    query.value = "";
    applyFilters();
    finder.hidden = true;
    findButton.setAttribute("aria-expanded", "false");
    stage.focus();
  }
});

lookImg.addEventListener("pointermove", placeLoupe);
lookImg.addEventListener("pointerleave", () => { loupe.hidden = true; });
document.getElementById("look-close").addEventListener("click", () => look.close());
look.addEventListener("click", (event) => {
  if (event.target === look) look.close();
});
look.addEventListener("close", () => {
  looking = false;
  loupe.hidden = true;
});

const CART_KEY = "ja-cart";
const cartButton = document.getElementById("cart");
const cartSheet = document.getElementById("cart-sheet");
const cartList = document.getElementById("cart-list");
const cartEmpty = document.getElementById("cart-empty");
const lookAdd = document.getElementById("look-add");
const lookNote = document.getElementById("look-note");

function readCart() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(CART_KEY) || "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch (err) {
    return {};
  }
}

function cartTotal(cart) {
  return Object.values(cart).reduce((sum, qty) => sum + qty, 0);
}

function paintAdd(piece) {
  if (!lookAdd || !piece) return;
  lookAdd.dataset.handle = piece.handle;
  const qty = readCart()[piece.handle] || 0;
  lookAdd.textContent = qty ? "Added" : "Add to cart";
  lookAdd.classList.toggle("is-in", qty > 0);
}

function paintCart() {
  const cart = readCart();
  const total = cartTotal(cart);
  const count = document.getElementById("cart-n");
  if (count) count.textContent = String(total);
  if (cartButton) cartButton.setAttribute("aria-label", "Cart, " + total);
  if (!cartList || !cartEmpty) return;
  cartList.replaceChildren();
  const handles = Object.keys(cart);
  cartEmpty.hidden = handles.length > 0;
  cartList.hidden = handles.length === 0;
  handles.forEach((handle) => {
    const piece = byHandle.get(handle);
    if (!piece) return;
    const row = document.createElement("li");
    const img = document.createElement("img");
    img.src = srcFor(piece);
    img.alt = "";
    const name = document.createElement("p");
    name.textContent = piece.title;
    const qty = document.createElement("span");
    qty.textContent = "× " + cart[handle];
    const buy = document.createElement("a");
    buy.href = buyUrl(piece);
    buy.target = "_blank";
    buy.rel = "noreferrer";
    buy.textContent = piece.listed ? "Buy" : "Find";
    row.append(img, name, qty, buy);
    cartList.append(row);
  });
}

function addCurrent() {
  const handle = lookAdd && lookAdd.dataset.handle;
  const piece = handle && byHandle.get(handle);
  if (!piece) return;
  const cart = readCart();
  cart[handle] = (cart[handle] || 0) + 1;
  sessionStorage.setItem(CART_KEY, JSON.stringify(cart));
  paintAdd(piece);
  paintCart();
  const total = cartTotal(cart);
  lookNote.textContent = cart[handle] === 1
    ? "Added to your cart."
    : "Added. Your cart has " + total + ".";
}

if (lookAdd) lookAdd.addEventListener("click", addCurrent);
if (cartButton) cartButton.addEventListener("click", () => {
  paintCart();
  looking = true;
  if (cartSheet && !cartSheet.open) cartSheet.showModal();
});
if (cartSheet) {
  document.getElementById("cart-close").addEventListener("click", () => cartSheet.close());
  cartSheet.addEventListener("click", (event) => {
    if (event.target === cartSheet) cartSheet.close();
  });
  cartSheet.addEventListener("close", () => {
    if (!look.open) looking = false;
  });
}
paintCart();

// What saved.js works with: the pieces, the one in front, and a way to bring one forward.
window.Orbit = {
  pieces,
  find: (handle) => byHandle.get(handle),
  current: () => shown,
  show(handle) {
    if (!byHandle.has(handle)) return;
    let index = list.findIndex((piece) => piece.handle === handle);
    if (index < 0) {
      clearFilters();
      index = list.findIndex((piece) => piece.handle === handle);
    }
    if (index >= 0) bring(index, 0.035);
    hint.classList.add("is-gone");
  },
  pause(on) { looking = Boolean(on); },
  money,
  shopUrl,
  srcFor,
  thumbFor,
};

let resizeTimer = 0;
window.addEventListener("resize", () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    renderMarks();
    paintRail();
  }, 120);
});

if (!pieces.length) {
  document.getElementById("cap-name").textContent = "The necklaces are still being cut out.";
  caption.classList.add("is-empty");
} else {
  shared = readShared();
  applyFilters();
  requestAnimationFrame(frame);
  window.setTimeout(liftVeil, 4000);
}

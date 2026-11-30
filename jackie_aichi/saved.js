// Saved pieces: the heart under the caption, the tray along the bottom,
// a link that carries the list, and the layered preview.
(function () {
  const Orbit = window.Orbit;
  if (!Orbit || !Orbit.pieces.length) return;

  const STORE = "jacquie-aiche-saved";
  const MOST_LAYERED = 3;

  const keep = document.getElementById("keep");
  const keepWord = document.getElementById("keep-word");
  const trayRow = document.getElementById("tray-row");
  const trayCount = document.getElementById("tray-count");
  const layerButton = document.getElementById("tray-layer");
  const shareButton = document.getElementById("tray-share");

  const layer = document.getElementById("layer");
  const layerStage = document.getElementById("layer-stage");
  const layerList = document.getElementById("layer-list");
  const layerPick = document.getElementById("layer-pick");
  const layerTotal = document.getElementById("layer-total");

  function load() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(STORE) || "[]");
      return Array.isArray(raw) ? raw.filter((handle) => Orbit.find(handle)) : [];
    } catch (err) {
      return [];
    }
  }

  function store() {
    try {
      window.localStorage.setItem(STORE, JSON.stringify(saved));
    } catch (err) {
      // Private windows can refuse storage. The list still works until the tab closes.
    }
  }

  let saved = load();
  let stack = [];

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function thumb(piece) {
    const img = element("img");
    img.src = Orbit.thumbFor(piece);
    img.alt = piece.title;
    img.draggable = false;
    return img;
  }

  function paintKeep() {
    const piece = Orbit.current();
    const on = Boolean(piece) && saved.includes(piece.handle);
    keep.disabled = !piece;
    keep.setAttribute("aria-pressed", String(on));
    keepWord.textContent = on ? "Saved" : "Save";
  }

  function paintTray() {
    trayCount.textContent = String(saved.length);
    trayRow.textContent = "";
    if (!saved.length) {
      trayRow.appendChild(element("p", "tray-empty", "Save a piece and it waits here."));
    }
    saved.forEach((handle) => {
      const piece = Orbit.find(handle);
      const item = element("div", "tray-item");
      const show = element("button", "tray-piece");
      show.type = "button";
      show.title = piece.title;
      show.setAttribute("aria-label", "Bring forward: " + piece.title);
      show.appendChild(thumb(piece));
      show.addEventListener("click", () => Orbit.show(handle));
      const drop = element("button", "tray-drop", "×");
      drop.type = "button";
      drop.setAttribute("aria-label", "Remove " + piece.title);
      drop.addEventListener("click", () => toggle(handle));
      item.append(show, drop);
      trayRow.appendChild(item);
    });
    layerButton.disabled = saved.length < 2;
    shareButton.disabled = !saved.length;
  }

  function toggle(handle) {
    saved = saved.includes(handle) ? saved.filter((item) => item !== handle) : saved.concat(handle);
    store();
    paintKeep();
    paintTray();
  }

  function shareUrl() {
    return window.location.origin + window.location.pathname + "#saved=" + saved.join(",");
  }

  function flash(button, words) {
    if (!button.dataset.label) button.dataset.label = button.textContent;
    button.textContent = words;
    window.clearTimeout(button.flashTimer);
    button.flashTimer = window.setTimeout(() => {
      button.textContent = button.dataset.label;
    }, 2200);
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      const field = element("textarea");
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      let done = false;
      try {
        done = document.execCommand("copy");
      } catch (inner) {
        done = false;
      }
      field.remove();
      return done;
    }
  }

  async function share() {
    const url = shareUrl();
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: "Necklaces from Jacquie Aiche", url });
      } catch (err) {
        // Closing the share sheet is not a failure.
      }
      return;
    }
    if (await copy(url)) flash(shareButton, "Link copied");
    else window.prompt("Copy this link", url);
  }

  // Layering. A piece can be worn anywhere from its shortest listed length
  // to its longest plus the extension chain.
  function reach(piece) {
    if (!piece.lengths.length) return { low: 14, high: 20, base: 16, known: false };
    const low = piece.lengths[0];
    return { low, high: piece.lengths[piece.lengths.length - 1] + piece.ext, base: low, known: true };
  }

  // Start each piece at a listed length, lowest first, and step the rest down
  // so two necklaces do not sit on the same line when the chain allows it.
  function arrange(handles) {
    const items = handles.map((handle) => ({ handle, length: reach(Orbit.find(handle)).base }));
    items.sort((a, b) => a.length - b.length);
    let floor = -Infinity;
    items.forEach((item) => {
      const piece = Orbit.find(item.handle);
      const span = reach(piece);
      if (item.length < floor) {
        const listed = piece.lengths.find((value) => value >= floor);
        item.length = listed !== undefined ? listed : Math.min(span.high, Math.max(span.low, floor));
      }
      floor = item.length + 2;
    });
    return items;
  }

  function inches(value) {
    return (Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0$/, "")) + "″";
  }

  function paintLayerStage() {
    layerStage.textContent = "";
    if (!stack.length) return;
    const width = layerStage.clientWidth;
    const height = layerStage.clientHeight - 30;
    // How far a necklace hangs grows with its length; the back of the neck takes about six inches.
    const longest = Math.max(18, ...stack.map((item) => item.length));
    const hang = (length) => (length - 6) / (longest - 6);
    const hung = stack.map((item) => {
      const piece = Orbit.find(item.handle);
      const tall = height * hang(item.length);
      return { item, piece, tall, wide: tall * (piece.w / piece.h) };
    });
    const widest = Math.max(...hung.map((entry) => entry.wide));
    const fit = widest > width * 0.86 ? (width * 0.86) / widest : 1;
    hung.sort((a, b) => b.tall - a.tall);
    let lastTag = Infinity;
    hung.forEach((entry, order) => {
      const img = element("img");
      img.src = Orbit.srcFor(entry.piece);
      img.alt = entry.piece.title;
      img.draggable = false;
      img.style.height = (entry.tall * fit).toFixed(1) + "px";
      img.style.width = (entry.wide * fit).toFixed(1) + "px";
      img.style.zIndex = String(order + 1);
      layerStage.appendChild(img);
      const tag = element("p", "layer-tag", inches(entry.item.length));
      const at = Math.min(entry.tall * fit, lastTag - 18);
      lastTag = at;
      tag.style.top = at.toFixed(1) + "px";
      layerStage.appendChild(tag);
    });
  }

  function paintLayerSide() {
    layerList.textContent = "";
    let total = 0;
    stack.slice().sort((a, b) => a.length - b.length).forEach((item) => {
      const piece = Orbit.find(item.handle);
      const span = reach(piece);
      total += piece.price;
      const row = element("li");
      const picture = element("span", "layer-thumb");
      picture.appendChild(thumb(piece));
      const words = element("div");
      words.appendChild(element("p", "layer-title", piece.title));
      const line = element("p", "layer-line");
      const step = element("span", "step");
      const less = element("button", "", "−");
      less.type = "button";
      less.disabled = item.length <= span.low;
      less.setAttribute("aria-label", "Shorter");
      less.addEventListener("click", () => {
        item.length = Math.max(span.low, item.length - 1);
        paintLayer();
      });
      const more = element("button", "", "+");
      more.type = "button";
      more.disabled = item.length >= span.high;
      more.setAttribute("aria-label", "Longer");
      more.addEventListener("click", () => {
        item.length = Math.min(span.high, item.length + 1);
        paintLayer();
      });
      step.append(less, element("output", "", inches(item.length)), more);
      line.appendChild(step);
      if (!span.known) line.appendChild(element("span", "layer-guess", "Length not listed"));
      line.appendChild(element("span", "layer-price", Orbit.money(piece.price)));
      words.appendChild(line);
      const drop = element("button", "layer-drop", "Remove");
      drop.type = "button";
      drop.disabled = stack.length < 2;
      drop.addEventListener("click", () => {
        stack = stack.filter((other) => other !== item);
        paintLayer();
      });
      row.append(picture, words, drop);
      layerList.appendChild(row);
    });
    layerTotal.textContent = Orbit.money(total);

    layerPick.textContent = "";
    const spare = saved.filter((handle) => !stack.some((item) => item.handle === handle));
    if (!spare.length) return;
    const full = stack.length >= MOST_LAYERED;
    layerPick.appendChild(element("p", "layer-pick-word", full ? "Remove one to try another" : "Add from saved"));
    spare.forEach((handle) => {
      const piece = Orbit.find(handle);
      const add = element("button", "tray-piece");
      add.type = "button";
      add.title = piece.title;
      add.disabled = full;
      add.setAttribute("aria-label", "Add " + piece.title);
      add.appendChild(thumb(piece));
      add.addEventListener("click", () => {
        stack.push({ handle, length: reach(piece).base });
        paintLayer();
      });
      layerPick.appendChild(add);
    });
  }

  function paintLayer() {
    paintLayerStage();
    paintLayerSide();
  }

  function openLayer() {
    if (saved.length < 2) return;
    stack = arrange(saved.slice(0, MOST_LAYERED));
    Orbit.pause(true);
    layer.showModal();
    paintLayer();
  }

  keep.addEventListener("click", () => {
    const piece = Orbit.current();
    if (piece) toggle(piece.handle);
  });
  layerButton.addEventListener("click", openLayer);
  shareButton.addEventListener("click", share);

  document.getElementById("layer-close").addEventListener("click", () => layer.close());
  layer.addEventListener("click", (event) => {
    if (event.target === layer) layer.close();
  });
  layer.addEventListener("close", () => Orbit.pause(false));
  window.addEventListener("resize", () => {
    if (layer.open) paintLayerStage();
  });

  document.addEventListener("orbit:front", paintKeep);

  paintKeep();
  paintTray();
})();

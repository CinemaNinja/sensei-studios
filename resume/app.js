/* Renders the scroll resume from RESUME, runs the motion, and wires the PDF button.
   Copy lives in content.js. */

(function () {
  const data = RESUME;
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!reduced) root.classList.add("motion");

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function pad(number) {
    return String(number).padStart(2, "0");
  }

  /* label is already-escaped HTML. Web links open in a new tab. */
  function link(label, href, className) {
    const web = /^https?:/.test(href);
    return (
      '<a class="' + (className || "ln") + '" href="' + esc(href) + '"' +
      (web ? ' target="_blank" rel="noopener"' : "") + ">" + label + "</a>"
    );
  }

  /* A line of copy is a string, or a list of strings and pieces with b, i, or href. */
  function rich(value) {
    if (value == null) return "";
    if (typeof value === "string") return esc(value);
    return value.map(function (piece) {
      if (typeof piece === "string") return esc(piece);
      let html = esc(piece.t);
      if (piece.i) html = "<em>" + html + "</em>";
      if (piece.b) html = "<strong>" + html + "</strong>";
      if (piece.href) html = link(html, piece.href);
      return html;
    }).join("");
  }

  const pipe = ' <span class="sep">|</span> ';

  function contactLine() {
    return data.contact.map(function (item) {
      return item.href ? link(esc(item.label), item.href) : esc(item.label);
    }).join(' <span class="sep">|</span> ');
  }

  function referenceContact(person) {
    const bits = [];
    if (person.phone) {
      bits.push(person.phoneHref ? link(esc(person.phone), person.phoneHref) : esc(person.phone));
    }
    if (person.email) bits.push(link(esc(person.email), "mailto:" + person.email));
    return bits.join(' <span class="sep">·</span> ');
  }

  /* The name, one line per word, one span per letter so the letters can rise in. */
  function nameMarkup(name) {
    let count = 0;
    const lines = name.split(" ").map(function (word) {
      const letters = word.split("").map(function (letter) {
        count += 1;
        return '<span class="ch" data-n="' + count + '">' + esc(letter) + "</span>";
      }).join("");
      return '<span class="h1-line">' + letters + "</span>";
    }).join(" ");
    return '<h1 aria-label="' + esc(name) + '"><span aria-hidden="true">' + lines + "</span></h1>";
  }

  function head(index, title) {
    return (
      '<header class="scene-head" data-parallax="0.16">' +
        '<span class="ghost" aria-hidden="true">' + pad(index) + "</span>" +
        '<p class="chapter-kicker reveal"><span>' + pad(index) + "</span></p>" +
        '<h2 class="scene-title watch"><span class="title-mask"><span class="title-inner">' + esc(title) + "</span></span></h2>" +
      "</header>"
    );
  }

  function ticker(reverse) {
    const phrase = data.titles.map(esc).join(' <i>|</i> ') + " <i>|</i> ";
    let run = "";
    for (let i = 0; i < 3; i += 1) run += "<span>" + phrase + "</span>";
    return (
      '<div class="ticker' + (reverse ? " ticker-reverse" : "") + '" data-parallax="' + (reverse ? "-0.3" : "0.3") + '" aria-hidden="true">' +
        '<div class="ticker-shift"><div class="ticker-track">' + run + run + "</div></div>" +
      "</div>"
    );
  }

  function skillsBlock() {
    const rows = data.skills.map(function (item) {
      return (
        '<div class="skill-row reveal glow">' +
          "<h3>" + esc(item.label) + "</h3>" +
          "<p>" + rich(item.value) + "</p>" +
        "</div>"
      );
    }).join("");
    return (
      '<div class="skill-table" data-stagger="70">' +
        '<div class="table-head reveal"><span>' + esc(data.skillsHead[0]) + "</span><span>" + esc(data.skillsHead[1]) + "</span></div>" +
        rows +
      "</div>"
    );
  }

  function rosterBlock() {
    return data.roster.map(function (group) {
      const brands = group.items.split(", ").map(function (brand, index) {
        return '<span class="roster-brand" data-n="' + index + '">' + esc(brand) + "</span>";
      }).join(", ");
      return '<p class="roster-group reveal watch"><strong>' + esc(group.label) + "</strong> " + brands + "</p>";
    }).join("");
  }

  function experienceBlock() {
    const items = data.experience.map(function (job) {
      const org = job.orgHref
        ? link(esc(job.org), job.orgHref, "ln org")
        : '<span class="org">' + esc(job.org) + "</span>";
      const bullets = job.bullets && job.bullets.length
        ? "<ul>" + job.bullets.map(function (bullet) { return "<li>" + rich(bullet) + "</li>"; }).join("") + "</ul>"
        : "";
      const work = job.work && job.work.length
        ? '<p class="xp-work">' + esc(data.workLabel) + " " +
          job.work.map(function (film) { return link(esc(film.label), film.href); }).join(' <span class="sep">|</span> ') +
          "</p>"
        : "";
      return (
        '<li class="xp reveal">' +
          '<article class="card glow tilt">' +
            '<header class="xp-head">' +
              "<h3>" + esc(job.role) + ", " + org + "</h3>" +
              '<p class="xp-meta">' + esc(job.meta) + "</p>" +
            "</header>" +
            bullets +
            work +
          "</article>" +
        "</li>"
      );
    }).join("");
    return '<ol class="timeline">' + items + "</ol>";
  }

  function fieldStrip() {
    if (!data.field || !data.field.length) return "";
    const figures = data.field.map(function (photo) {
      return (
        '<figure class="reveal">' +
          '<div class="field-frame" data-parallax="0.09">' +
            '<img src="' + esc(photo.src) + '" alt="' + esc(photo.alt) + '" width="750" height="750" loading="lazy" decoding="async">' +
          "</div>" +
        "</figure>"
      );
    }).join("");
    return '<div class="field-strip" data-stagger="110">' + figures + "</div>";
  }

  function creditsBlock() {
    return (
      '<ul class="credit-list" data-stagger="90">' +
        data.credits.map(function (credit) {
          return '<li class="reveal"><div class="card glow">' + rich(credit) + "</div></li>";
        }).join("") +
      "</ul>"
    );
  }

  function educationBlock() {
    return data.education.map(function (item) {
      return (
        '<div class="reveal"><article class="card glow tilt">' +
          '<header class="xp-head">' +
            "<h3>" + esc(item.school) + "</h3>" +
            '<p class="xp-meta">' + esc(item.time) + "</p>" +
          "</header>" +
          '<p class="edu-detail">' + esc(item.detail) + "</p>" +
        "</article></div>"
      );
    }).join("");
  }

  function referencesBlock() {
    const rows = data.references.filter(function (person) { return person.name; }).map(function (person) {
      return (
        '<div class="ref-row reveal glow">' +
          "<h3>" + esc(person.name) + "</h3>" +
          "<p>" + referenceContact(person) + "</p>" +
        "</div>"
      );
    }).join("");
    return (
      '<div class="ref-table" data-stagger="60">' +
        '<div class="table-head reveal"><span>' + esc(data.referencesHead[0]) + "</span><span>" + esc(data.referencesHead[1]) + "</span></div>" +
        rows +
      "</div>"
    );
  }

  function scene(id, label, index, title, body) {
    return (
      '<section class="scene" data-title="' + esc(label) + '" id="' + id + '">' +
        '<div class="scene-body">' + head(index, title) + body + "</div>" +
      "</section>"
    );
  }

  function renderScreen() {
    const summary = data.summary.split(" ").map(function (word) {
      return '<span class="w">' + esc(word) + "</span>";
    }).join(" ");

    return (
      '<div class="curtain screen-only" aria-hidden="true"><i></i><i></i></div>' +
      '<div class="aura screen-only" aria-hidden="true"><i></i><i></i><i></i></div>' +
      '<header class="topbar screen-only">' +
        '<a class="brand" href="/">' +
          '<img class="brand-mark" src="/assets/cinema_samurai_logo_nav.webp?v=4" alt="" width="36" height="32">' +
          '<img class="brand-word" src="/assets/sensei_studios_wordmark.webp?v=4" alt="Sensei Studios" width="114" height="30">' +
        "</a>" +
        '<p class="topbar-name">' + esc(data.name) + "</p>" +
        '<button type="button" class="pdf-btn" data-download>Download PDF</button>' +
      "</header>" +
      '<nav class="rail screen-only" aria-label="Resume sections"></nav>' +
      '<div class="progress screen-only" aria-hidden="true"><span></span></div>' +
      '<main id="story" class="screen-only">' +
        '<section class="scene scene-open" data-title="Open" id="open">' +
          '<div class="scene-sticky">' +
            '<div class="open-copy">' +
              '<p class="eyebrow rise">Resume</p>' +
              nameMarkup(data.name) +
              '<p class="lede rise">' + data.titles.map(esc).join(pipe) + "</p>" +
              '<p class="meta rise">' + contactLine() + "</p>" +
              '<p class="rise"><button type="button" class="pdf-btn pdf-btn-lg pdf-btn-pulse" data-download>Download PDF</button></p>' +
              '<p class="pdf-status" data-pdf-status role="status"></p>' +
            "</div>" +
            '<figure class="open-still">' +
              '<div class="open-frame">' +
                '<img src="' + esc(data.hero.src) + '" alt="' + esc(data.hero.alt) + '" width="1500" height="1001">' +
              "</div>" +
            "</figure>" +
            '<span class="scroll-cue" aria-hidden="true"></span>' +
          "</div>" +
        "</section>" +
        ticker(false) +
        scene("summary", "Summary", 2, data.summaryTitle, '<p class="summary">' + summary + "</p>") +
        scene("skills", "Skills", 3, data.skillsTitle, skillsBlock()) +
        scene("roster", "Roster", 4, data.rosterTitle, '<div class="roster">' + rosterBlock() + "</div>") +
        scene("experience", "Experience", 5, data.experienceTitle, experienceBlock() + fieldStrip()) +
        ticker(true) +
        scene("credits", "Credits", 6, data.creditsTitle, creditsBlock()) +
        scene("education", "Education", 7, data.educationTitle, educationBlock()) +
        scene(
          "references",
          "References",
          8,
          data.referencesTitle,
          referencesBlock() +
            '<p class="close-cta reveal"><button type="button" class="pdf-btn pdf-btn-lg" data-download>Download PDF</button></p>' +
            '<p class="pdf-status" data-pdf-status role="status"></p>'
        ) +
      "</main>"
    );
  }

  /* Plain version for the browser's own print dialog. */
  function renderPrint() {
    return (
      "<article>" +
        "<h1>" + esc(data.name) + "</h1>" +
        "<p><strong>" + data.titles.map(esc).join(" | ") + "</strong></p>" +
        "<p>" + data.contact.map(function (item) { return esc(item.label); }).join(" | ") + "</p>" +
        "<h2>" + esc(data.summaryTitle) + "</h2><p>" + esc(data.summary) + "</p>" +
        "<h2>" + esc(data.skillsTitle) + "</h2>" +
        data.skills.map(function (item) {
          return "<p><strong>" + esc(item.label) + "</strong> " + rich(item.value) + "</p>";
        }).join("") +
        "<h2>" + esc(data.rosterTitle) + "</h2>" +
        data.roster.map(function (group) {
          return "<p><strong>" + esc(group.label) + "</strong> " + esc(group.items) + "</p>";
        }).join("") +
        "<h2>" + esc(data.experienceTitle) + "</h2>" +
        data.experience.map(function (job) {
          const bullets = job.bullets && job.bullets.length
            ? "<ul>" + job.bullets.map(function (bullet) { return "<li>" + rich(bullet) + "</li>"; }).join("") + "</ul>"
            : "";
          const work = job.work && job.work.length
            ? "<p>" + esc(data.workLabel) + " " + job.work.map(function (film) { return link(esc(film.label), film.href); }).join(" | ") + "</p>"
            : "";
          return "<h3>" + esc(job.role) + ", " + esc(job.org) + " — " + esc(job.meta) + "</h3>" + bullets + work;
        }).join("") +
        "<h2>" + esc(data.creditsTitle) + "</h2><ul>" +
        data.credits.map(function (credit) { return "<li>" + rich(credit) + "</li>"; }).join("") + "</ul>" +
        "<h2>" + esc(data.educationTitle) + "</h2>" +
        data.education.map(function (item) {
          return "<h3>" + esc(item.school) + " — " + esc(item.time) + "</h3><p>" + esc(item.detail) + "</p>";
        }).join("") +
        "<h2>" + esc(data.referencesTitle) + "</h2>" +
        data.references.filter(function (person) { return person.name; }).map(function (person) {
          return "<p><strong>" + esc(person.name) + "</strong> " + [person.phone, person.email].filter(Boolean).map(esc).join(" · ") + "</p>";
        }).join("") +
      "</article>"
    );
  }

  document.getElementById("resume-root").innerHTML = renderScreen();
  document.getElementById("print-root").innerHTML = renderPrint();

  function all(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  const scenes = all(".scene");
  const rail = document.querySelector(".rail");
  const progress = document.querySelector(".progress span");
  const statusNodes = all("[data-pdf-status]");
  const openScene = document.getElementById("open");
  const summaryNode = document.querySelector(".summary");
  const words = all(".w", summaryNode);
  const timeline = document.querySelector(".timeline");
  const parallax = all("[data-parallax]");
  const tickers = all(".ticker");
  let litWords = reduced ? words.length : 0;

  rail.innerHTML = scenes.map(function (item, index) {
    return '<a href="#' + item.id + '"><span>' + pad(index + 1) + "</span>" + esc(item.dataset.title) + "</a>";
  }).join("");

  /* Order and delay values, set here so no inline style is needed in the markup. */
  all("[data-n]").forEach(function (node) {
    node.style.setProperty("--n", node.dataset.n);
  });
  all(".rise").forEach(function (node, index) {
    node.style.setProperty("--d", 700 + index * 130 + "ms");
  });
  all("[data-stagger]").forEach(function (group) {
    const step = Number(group.dataset.stagger) || 80;
    all(".reveal", group).forEach(function (node, index) {
      node.style.setProperty("--d", index * step + "ms");
    });
  });

  /* Things rise in the first time they come on screen. */
  const watched = all(".reveal, .watch");
  if (reduced || !("IntersectionObserver" in window)) {
    watched.forEach(function (node) { node.classList.add("is-in"); });
  } else {
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.06 });
    watched.forEach(function (node) { observer.observe(node); });
  }

  function setStatus(message) {
    statusNodes.forEach(function (node) { node.textContent = message; });
  }

  function clamp(value, low, high) {
    return Math.min(high, Math.max(low, value));
  }

  let queued = false;
  let lastY = window.scrollY;
  let velocity = 0;

  function frame() {
    queued = false;
    const vh = window.innerHeight;
    const max = root.scrollHeight - vh;
    progress.style.transform = "scaleX(" + (max > 0 ? window.scrollY / max : 0) + ")";

    let active = 0;
    scenes.forEach(function (item, index) {
      if (item.getBoundingClientRect().top < vh * 0.45) active = index;
    });
    Array.prototype.forEach.call(rail.children, function (item, index) {
      item.classList.toggle("is-active", index === active);
    });

    if (reduced) return;

    /* The opening scene: how far through its pinned stretch. */
    const openRect = openScene.getBoundingClientRect();
    const span = Math.max(openScene.offsetHeight - vh, vh * 0.5);
    openScene.style.setProperty("--p", clamp(-openRect.top / span, 0, 1).toFixed(3));

    /* The summary lights up word by word as it crosses the screen. */
    const summaryRect = summaryNode.getBoundingClientRect();
    const read = clamp((vh * 0.82 - summaryRect.top) / (summaryRect.height + vh * 0.3), 0, 1);
    const lit = Math.round(read * words.length);
    if (lit !== litWords) {
      const from = Math.min(lit, litWords);
      const to = Math.max(lit, litWords);
      for (let i = from; i < to; i += 1) words[i].classList.toggle("on", i < lit);
      litWords = lit;
    }

    /* The line beside the jobs fills as you read down. */
    const lineRect = timeline.getBoundingClientRect();
    timeline.style.setProperty("--fill", clamp((vh * 0.62 - lineRect.top) / lineRect.height, 0, 1).toFixed(3));

    /* Photos and the big numbers drift against the scroll. */
    parallax.forEach(function (node) {
      const rect = node.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > vh + 200) return;
      const offset = rect.top + rect.height / 2 - vh / 2;
      node.style.setProperty("--py", (offset * -Number(node.dataset.parallax)).toFixed(1));
    });

    /* Scroll speed leans the title bands, then settles. */
    const delta = clamp(window.scrollY - lastY, -70, 70);
    lastY = window.scrollY;
    velocity += (delta - velocity) * 0.22;
    if (Math.abs(velocity) < 0.05) velocity = 0;
    tickers.forEach(function (node) { node.style.setProperty("--v", velocity.toFixed(2)); });
    if (velocity !== 0) request();
  }

  function request() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(frame);
  }

  /* A light follows the pointer across a card, and the card leans toward it. */
  if (finePointer && !reduced) {
    let hot = null;
    const rest = function (card) {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    };
    document.addEventListener("pointermove", function (event) {
      const card = event.target.closest ? event.target.closest(".glow") : null;
      if (hot && hot !== card) rest(hot);
      hot = card;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      card.style.setProperty("--mx", x.toFixed(0) + "px");
      card.style.setProperty("--my", y.toFixed(0) + "px");
      if (card.classList.contains("tilt")) {
        card.style.setProperty("--rx", ((y / rect.height - 0.5) * -3.2).toFixed(2) + "deg");
        card.style.setProperty("--ry", ((x / rect.width - 0.5) * 3.6).toFixed(2) + "deg");
      }
    }, { passive: true });
    document.addEventListener("pointerleave", function () {
      if (hot) rest(hot);
      hot = null;
    });
  }

  document.addEventListener("click", function (event) {
    const button = event.target.closest("[data-download]");
    if (!button) return;
    event.preventDefault();
    setStatus("Preparing the PDF…");
    try {
      SenseiResumePdf.downloadResumePdf(data);
      setStatus("Downloaded " + data.pdfName);
    } catch (error) {
      setStatus("The file builder failed. Use the print dialog and choose Save as PDF.");
      window.print();
    }
  });

  frame();
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
})();

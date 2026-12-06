/* Renders the scroll resume from RESUME and wires the PDF button. */

(function () {
  const data = RESUME;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function referenceIdentity(person) {
    const bits = [person.name];
    if (person.title) bits.push(person.title);
    if (person.org) bits.push(person.org);
    return bits.join(", ");
  }

  function referenceLinks(person) {
    const bits = [];
    if (person.phone && person.phoneHref) {
      bits.push('<a href="' + esc(person.phoneHref) + '">' + esc(person.phone) + "</a>");
    }
    if (person.phone2 && person.phone2Href) {
      bits.push('<a href="' + esc(person.phone2Href) + '">' + esc(person.phone2) + "</a>");
    }
    if (person.email) {
      bits.push('<a href="mailto:' + esc(person.email) + '">' + esc(person.email) + "</a>");
    }
    return bits.join(" · ");
  }

  function referencePlain(person) {
    const bits = [referenceIdentity(person)];
    if (person.phone) bits.push(person.phone);
    if (person.phone2) bits.push(person.phone2);
    if (person.email) bits.push(person.email);
    return bits.join(" · ");
  }

  function referenceBlock(resume) {
    if (!resume.references || !resume.references.length) return "";
    return resume.references.map(function (person) {
      if (!person.name) return "";
      const links = referenceLinks(person);
      return (
        '<p class="reference"><span>Reference</span>' +
        esc(referenceIdentity(person)) +
        (links ? " · " + links : "") +
        "</p>"
      );
    }).join("");
  }

  function referencePrint(resume) {
    if (!resume.references || !resume.references.length) return "";
    return "<h2>References</h2>" + resume.references.map(function (person) {
      if (!person.name) return "";
      return "<p>" + esc(referencePlain(person)) + "</p>";
    }).join("");
  }

  function fieldStrip(resume) {
    if (!resume.field || !resume.field.length) return "";
    const figures = resume.field.map(function (photo) {
      return (
        "<figure>" +
          '<div class="field-frame">' +
            '<img src="' + esc(photo.src) + '" alt="' + esc(photo.alt) + '" width="750" height="750" loading="lazy" decoding="async">' +
          "</div>" +
          "<figcaption>" + esc(photo.caption) + "</figcaption>" +
        "</figure>"
      );
    }).join("");
    return '<div class="field-strip" aria-label="In the field">' + figures + "</div>";
  }

  function filmMarkup(chapter, plain) {
    const films = (chapter.films || (chapter.film ? [chapter.film] : [])).filter(function (film) {
      return film && film.href;
    });
    if (!films.length) return "";
    if (plain) {
      return films.map(function (film) {
        return "<p>Film: <a href=\"" + esc(film.href) + "\">" + esc(film.label || film.href) + "</a></p>";
      }).join("");
    }
    return films.map(function (film) {
      return '<p class="reference"><span>Film</span><a href="' + esc(film.href) + '">' + esc(film.label || film.href) + "</a></p>";
    }).join("");
  }

  function chaptersBlock(resume) {
    if (!resume.chapters || !resume.chapters.length) return "";
    return resume.chapters.map(function (chapter) {
      const bullets = chapter.bullets.map(function (bullet) {
        return "<li>" + esc(bullet) + "</li>";
      }).join("");
      const when = [chapter.role, chapter.time].filter(Boolean).join(" · ");
      const linked = chapter.reference ? referenceLinks(chapter.reference) : "";
      const who = chapter.reference && chapter.reference.name
        ? '<p class="reference"><span>Reference</span>' + esc(referenceIdentity(chapter.reference)) + (linked ? " · " + linked : "") + "</p>"
        : "";
      const film = filmMarkup(chapter, false);
      return (
        "<article>" +
          "<h2>" + esc(chapter.org) + "</h2>" +
          '<p class="role">' + esc(when) + "</p>" +
          "<ul>" + bullets + "</ul>" +
          film +
          who +
        "</article>"
      );
    }).join("");
  }

  function contactBits() {
    return [
      data.location,
      data.phone,
      data.email,
      data.siteLabel
    ];
  }

  function renderScreen() {
    const lanes = data.lanes.map(function (lane) {
      const points = lane.points.map(function (point) {
        return "<li>" + esc(point) + "</li>";
      }).join("");
      return (
        '<article class="lane" style="--i:' + lane.index + '">' +
          '<p class="lane-index">' + esc(lane.index) + "</p>" +
          "<h3>" + esc(lane.title) + "</h3>" +
          '<p class="lane-kicker">' + esc(lane.kicker) + "</p>" +
          "<p>" + esc(lane.body) + "</p>" +
          "<ul>" + points + "</ul>" +
        "</article>"
      );
    }).join("");

    const credits = data.credits.map(function (credit) {
      return (
        "<li><strong>" + esc(credit.name) + "</strong><span>" + esc(credit.detail) + "</span></li>"
      );
    }).join("");

    const tools = data.tools.map(function (tool) {
      return "<li>" + esc(tool) + "</li>";
    }).join("");

    const education = (data.education || []).map(function (item) {
      const when = [item.credential, item.time].filter(Boolean).join(" · ");
      return "<li><strong>" + esc(item.school) + "</strong><span>" + esc(when) + "</span></li>";
    }).join("");

    const practice = data.practice.bullets.map(function (bullet) {
      return "<li>" + esc(bullet) + "</li>";
    }).join("");

    return (
      '<header class="topbar screen-only">' +
        '<a class="brand" href="/">' +
          '<img src="/assets/cinema_samurai_logo_nav.webp?v=4" alt="" width="36" height="32">' +
          "<span>Sensei Studios</span>" +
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
              '<p class="eyebrow">Resume · Optimus</p>' +
              "<h1>" + esc(data.name) + "</h1>" +
              "<p class=\"lede\">" + esc(data.headline) + "</p>" +
              '<p class="meta">' + contactBits().map(esc).join(" · ") + "</p>" +
              '<button type="button" class="pdf-btn pdf-btn-lg" data-download>Download PDF</button>' +
              '<p class="pdf-status" data-pdf-status role="status"></p>' +
            "</div>" +
            '<figure class="open-still">' +
              '<img src="/assets/about/about-waterfall.webp" alt="Daniel Kelly Brown filming on location with a cinema camera" width="1500" height="1001">' +
              "<figcaption>On location, with the camera and the rig.</figcaption>" +
            "</figure>" +
          "</div>" +
        "</section>" +
        '<section class="scene scene-practice" data-title="Practice" id="practice">' +
          '<div class="scene-sticky">' +
            '<div class="chapter-kicker"><span>02</span> Practice</div>' +
            "<blockquote>“" + esc(data.quote) + "”</blockquote>" +
            data.summary.map(function (paragraph) {
              return "<p class=\"measure\">" + esc(paragraph) + "</p>";
            }).join("") +
          "</div>" +
        "</section>" +
        '<section class="scene scene-lanes" data-title="Fit" id="fit">' +
          '<div class="scene-sticky scene-sticky-top">' +
            '<div class="chapter-kicker"><span>03</span> Where it fits Optimus</div>' +
            '<p class="target">' + esc(data.target) + "</p>" +
            '<div class="lane-grid">' + lanes + "</div>" +
          "</div>" +
        "</section>" +
        '<section class="scene scene-chapters" data-title="Work" id="work">' +
          '<div class="scene-sticky scene-sticky-top">' +
            '<div class="chapter-kicker"><span>04</span> Work</div>' +
            '<div class="proof-grid">' + chaptersBlock(data) + "</div>" +
            fieldStrip(data) +
          "</div>" +
        "</section>" +
        '<section class="scene scene-proof" data-title="Proof" id="proof">' +
          '<div class="scene-sticky scene-sticky-top">' +
            '<div class="chapter-kicker"><span>05</span> Proof</div>' +
            '<div class="proof-grid">' +
              "<article>" +
                "<h2>" + esc(data.practice.org) + "</h2>" +
                "<p class=\"role\">" + esc(data.practice.role) + " · " + esc(data.practice.place) + " · " + esc(data.practice.time) + "</p>" +
                "<ul>" + practice + "</ul>" +
              "</article>" +
              "<article>" +
                "<h2>Selected credits</h2>" +
                "<ul class=\"credits\">" + credits + "</ul>" +
              "</article>" +
            "</div>" +
          "</div>" +
        "</section>" +
        '<section class="scene scene-proof" data-title="Education" id="education">' +
          '<div class="scene-sticky scene-sticky-top">' +
            '<div class="chapter-kicker"><span>06</span> Education</div>' +
            '<ul class="credits">' + education + "</ul>" +
          "</div>" +
        "</section>" +
        '<section class="scene scene-systems" data-title="Systems" id="systems">' +
          '<div class="scene-sticky">' +
            '<div class="split">' +
              "<div>" +
                '<div class="chapter-kicker"><span>07</span> Systems he runs</div>' +
                "<ul class=\"tools\">" + tools + "</ul>" +
              "</div>" +
              "<aside>" +
                '<p class="eyebrow">With machines</p>' +
                "<p>" + esc(data.stance) + "</p>" +
              "</aside>" +
            "</div>" +
          "</div>" +
        "</section>" +
        '<section class="scene scene-close" data-title="File" id="file">' +
          '<div class="scene-sticky">' +
            '<div class="chapter-kicker"><span>08</span> The file</div>' +
            "<h2>A PDF a recruiter can keep.</h2>" +
            "<p class=\"measure\">The page is the walk-through. The download is a two-page letter resume built from the same words.</p>" +
            '<button type="button" class="pdf-btn pdf-btn-lg" data-download>Download PDF</button>' +
            referenceBlock(data) +
            '<ul class="close-links">' +
              "<li><a href=\"" + esc(data.phoneHref) + "\">" + esc(data.phone) + "</a></li>" +
              "<li><a href=\"mailto:" + esc(data.email) + "\">" + esc(data.email) + "</a></li>" +
              "<li><a href=\"" + esc(data.site) + "\">" + esc(data.siteLabel) + "</a></li>" +
              "<li><a href=\"" + esc(data.youtube) + "\">YouTube</a></li>" +
            "</ul>" +
          "</div>" +
        "</section>" +
      "</main>"
    );
  }

  function renderPrint() {
    const lanes = data.lanes.map(function (lane) {
      const points = lane.points.map(function (point) {
        return "<li>" + esc(point) + "</li>";
      }).join("");
      return "<h3>" + esc(lane.title) + " — " + esc(lane.kicker) + "</h3><p>" + esc(lane.body) + "</p><ul>" + points + "</ul>";
    }).join("");
    const credits = data.credits.map(function (credit) {
      return "<li><strong>" + esc(credit.name) + ".</strong> " + esc(credit.detail) + "</li>";
    }).join("");
    return (
      "<article>" +
        "<h1>" + esc(data.name) + "</h1>" +
        "<p>" + esc(data.headline) + "</p>" +
        "<p>" + esc(data.location) + " · " + esc(data.phone) + " · " + esc(data.email) + " · " + esc(data.siteLabel) + "</p>" +
        "<h2>Target</h2><p>" + esc(data.target) + "</p>" +
        "<h2>Profile</h2>" + data.summary.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
        "<h2>Where the work fits</h2>" + lanes +
        "<h2>Work</h2>" + (data.chapters || []).map(function (chapter) {
          const when = [chapter.role, chapter.time].filter(Boolean).join(", ");
          const bullets = chapter.bullets.map(function (bullet) { return "<li>" + esc(bullet) + "</li>"; }).join("");
          const who = chapter.reference && chapter.reference.name ? "<p>Reference: " + esc(referencePlain(chapter.reference)) + "</p>" : "";
          const film = filmMarkup(chapter, true);
          return "<h3>" + esc(chapter.org) + "</h3><p>" + esc(when) + "</p><ul>" + bullets + "</ul>" + film + who;
        }).join("") +
        "<h2>Practice</h2><p><strong>" + esc(data.practice.org) + "</strong> — " + esc(data.practice.role) + ", " + esc(data.practice.place) + ", " + esc(data.practice.time) + "</p>" +
        "<ul>" + data.practice.bullets.map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("") + "</ul>" +
        "<h2>Selected credits</h2><ul>" + credits + "</ul>" +
        "<h2>Education</h2><ul>" + (data.education || []).map(function (item) {
          const when = [item.credential, item.time].filter(Boolean).join(", ");
          return "<li><strong>" + esc(item.school) + ".</strong> " + esc(when) + "</li>";
        }).join("") + "</ul>" +
        "<h2>Systems</h2><p>" + data.tools.map(esc).join(" · ") + "</p>" +
        "<h2>How he works with machines</h2><p>" + esc(data.stance) + "</p>" +
        referencePrint(data) +
      "</article>"
    );
  }

  document.getElementById("resume-root").innerHTML = renderScreen();
  document.getElementById("print-root").innerHTML = renderPrint();

  const scenes = Array.prototype.slice.call(document.querySelectorAll(".scene"));
  const rail = document.querySelector(".rail");
  const progress = document.querySelector(".progress span");
  const statusNodes = Array.prototype.slice.call(document.querySelectorAll("[data-pdf-status]"));

  rail.innerHTML = scenes.map(function (scene, index) {
    return '<a href="#' + scene.id + '"><span>' + String(index + 1).padStart(2, "0") + "</span>" + esc(scene.dataset.title) + "</a>";
  }).join("");

  function setStatus(message) {
    statusNodes.forEach(function (node) { node.textContent = message; });
  }

  function onScroll() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const amount = max > 0 ? window.scrollY / max : 0;
    progress.style.transform = "scaleX(" + amount + ")";

    let active = 0;
    scenes.forEach(function (scene, index) {
      const rect = scene.getBoundingClientRect();
      const total = Math.max(scene.offsetHeight - window.innerHeight, 1);
      const raw = Math.min(1, Math.max(0, -rect.top / total));
      scene.style.setProperty("--p", reduced ? "1" : String(raw));
      if (rect.top < window.innerHeight * 0.45) active = index;
    });
    Array.prototype.forEach.call(rail.children, function (link, index) {
      link.classList.toggle("is-active", index === active);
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

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
})();

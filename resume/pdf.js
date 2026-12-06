/* Builds a letter-size PDF from RESUME. No external library.
   Edit copy in content.js, not here. */

(function (root) {
  const PAGE_W = 612;
  const PAGE_H = 792;
  const M = 48;
  const RIGHT = PAGE_W - M;

  function ascii(value) {
    return String(value == null ? "" : value)
      .replace(/\u2014/g, "-")
      .replace(/\u2013/g, "-")
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\u00b7/g, "|")
      .replace(/\u2026/g, "...")
      .replace(/[^\x20-\x7E\n]/g, "");
  }

  function pdfEscape(value) {
    return ascii(value).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  }

  function wrap(value, size, width, bold) {
    const text = ascii(value).replace(/\s+/g, " ").trim();
    if (!text) return [];
    const charW = size * (bold ? 0.52 : 0.48);
    const max = Math.max(12, Math.floor(width / charW));
    const words = text.split(" ");
    const lines = [];
    let line = "";
    words.forEach(function (word) {
      const next = line ? line + " " + word : word;
      if (next.length > max && line) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    });
    if (line) lines.push(line);
    return lines;
  }

  function Layout() {
    this.pages = [];
    this.commands = [];
    this.y = PAGE_H - 46;
    this.page = 0;
    this.newPage();
  }

  Layout.prototype.stamp = function () {
    this.commands.push("0.4 0.4 0.42 rg");
    this.commands.push("BT /F1 8 Tf 1 0 0 1 " + M + " 28 Tm (Daniel Kelly Brown | Sensei Studios | senseistudios.com/resume) Tj ET");
    this.commands.push("BT /F1 8 Tf 1 0 0 1 " + (RIGHT - 70) + " 28 Tm (Page " + this.page + ") Tj ET");
  };

  Layout.prototype.newPage = function () {
    if (this.page) {
      this.stamp();
      this.pages.push(this.commands.join("\n"));
    }
    this.page += 1;
    this.commands = [];
    this.y = PAGE_H - 46;
    this.commands.push("0.97 0.96 0.94 rg");
    this.commands.push("0 0 " + PAGE_W + " " + PAGE_H + " re f");
    this.commands.push("0.95 0.62 0.16 rg");
    this.commands.push("0 " + (PAGE_H - 8) + " " + PAGE_W + " 8 re f");
  };

  Layout.prototype.need = function (height) {
    if (this.y - height < 44) this.newPage();
  };

  Layout.prototype.text = function (font, size, x, y, value, color) {
    this.commands.push(color || "0.08 0.09 0.12 rg");
    this.commands.push("BT");
    this.commands.push("/" + font + " " + size + " Tf");
    this.commands.push("1 0 0 1 " + x.toFixed(2) + " " + y.toFixed(2) + " Tm");
    this.commands.push("(" + pdfEscape(value) + ") Tj");
    this.commands.push("ET");
  };

  Layout.prototype.rule = function () {
    this.need(12);
    this.y -= 4;
    this.commands.push("0.95 0.62 0.16 RG");
    this.commands.push("0.8 w");
    this.commands.push(M + " " + this.y.toFixed(2) + " m " + RIGHT + " " + this.y.toFixed(2) + " l S");
    this.y -= 12;
  };

  Layout.prototype.paragraph = function (value, size, font, color, gap, indent) {
    const lines = wrap(value, size, RIGHT - M - (indent || 0), font === "F2");
    const leading = size + 3;
    lines.forEach(function (line) {
      this.need(leading);
      this.text(font, size, M + (indent || 0), this.y - size, line, color);
      this.y -= leading;
    }, this);
    this.y -= gap == null ? 6 : gap;
  };

  Layout.prototype.heading = function (value) {
    this.need(28);
    this.y -= 8;
    this.text("F2", 11, M, this.y - 11, ascii(value).toUpperCase(), "0.45 0.28 0.05 rg");
    this.y -= 16;
    this.commands.push("0.82 0.78 0.7 RG");
    this.commands.push("0.4 w");
    this.commands.push(M + " " + this.y.toFixed(2) + " m " + RIGHT + " " + this.y.toFixed(2) + " l S");
    this.y -= 12;
  };

  Layout.prototype.bullet = function (value) {
    const lines = wrap(value, 10, RIGHT - M - 16, false);
    const leading = 13;
    this.need(leading);
    this.text("F2", 10, M, this.y - 10, "-", "0.72 0.42 0.08 rg");
    lines.forEach(function (line, index) {
      if (index) this.need(leading);
      this.text("F1", 10, M + 14, this.y - 10, line, "0.12 0.13 0.16 rg");
      this.y -= leading;
    }, this);
    this.y -= 2;
  };

  Layout.prototype.finish = function () {
    this.stamp();
    this.pages.push(this.commands.join("\n"));
    return this.pages;
  };

  function buildResumePdf(resume) {
    const layout = new Layout();
    layout.text("F2", 22, M, layout.y - 22, resume.name, "0.08 0.09 0.12 rg");
    layout.y -= 28;
    layout.text("F1", 11, M, layout.y - 11, resume.headline, "0.28 0.24 0.18 rg");
    layout.y -= 16;
    layout.paragraph(
      resume.location + "  |  " + resume.phone + "  |  " + resume.email + "  |  " + resume.siteLabel,
      9,
      "F1",
      "0.25 0.27 0.3 rg",
      2
    );
    layout.rule();
    layout.heading("Target");
    layout.paragraph(resume.target, 10.5, "F1", "0.1 0.11 0.14 rg", 4);
    layout.heading("Profile");
    resume.summary.forEach(function (paragraph) {
      layout.paragraph(paragraph, 10.5, "F1", "0.1 0.11 0.14 rg", 4);
    });
    layout.heading("Where the work fits");
    resume.lanes.forEach(function (lane) {
      layout.need(16);
      layout.text("F2", 11, M, layout.y - 11, lane.title + "  -  " + lane.kicker, "0.1 0.11 0.14 rg");
      layout.y -= 15;
      layout.paragraph(lane.body, 10, "F1", "0.15 0.16 0.18 rg", 2);
      lane.points.forEach(function (point) {
        layout.bullet(point);
      });
      layout.y -= 4;
    });
    if (resume.chapters && resume.chapters.length) {
      layout.heading("Work");
      resume.chapters.forEach(function (chapter) {
        const when = [chapter.role, chapter.time].filter(Boolean).join("  |  ");
        layout.need(16);
        layout.text("F2", 11, M, layout.y - 11, chapter.org, "0.1 0.11 0.14 rg");
        layout.y -= 14;
        if (when) layout.paragraph(when, 9, "F1", "0.35 0.32 0.28 rg", 2);
        chapter.bullets.forEach(function (bullet) { layout.bullet(bullet); });
        const films = chapter.films || (chapter.film ? [chapter.film] : []);
        films.forEach(function (film) {
          if (film && film.href) {
            layout.paragraph("Film: " + (film.label || "Film") + "  |  " + film.href, 10, "F1", "0.15 0.16 0.18 rg", 4);
          }
        });
        if (chapter.reference && chapter.reference.name) {
          const person = chapter.reference;
          const bits = [(person.title ? person.name + ", " + person.title + ", " + person.org : person.name + ", " + person.org)];
          if (person.phone) bits.push(person.phone);
          if (person.phone2) bits.push(person.phone2);
          if (person.email) bits.push(person.email);
          layout.paragraph("Reference: " + bits.join("  |  "), 10, "F1", "0.15 0.16 0.18 rg", 6);
        }
      });
    }
    layout.heading("Practice");
    layout.need(16);
    layout.text(
      "F2",
      11,
      M,
      layout.y - 11,
      resume.practice.org + "  -  " + resume.practice.role,
      "0.1 0.11 0.14 rg"
    );
    layout.y -= 14;
    layout.paragraph(resume.practice.place + "  |  " + resume.practice.time, 9, "F1", "0.35 0.32 0.28 rg", 2);
    resume.practice.bullets.forEach(function (bullet) {
      layout.bullet(bullet);
    });
    layout.heading("Selected credits");
    resume.credits.forEach(function (credit) {
      layout.need(14);
      layout.text("F2", 10, M, layout.y - 10, credit.name, "0.1 0.11 0.14 rg");
      layout.y -= 13;
      layout.paragraph(credit.detail, 10, "F1", "0.15 0.16 0.18 rg", 3);
    });
    if (resume.education && resume.education.length) {
      layout.heading("Education");
      resume.education.forEach(function (item) {
        const when = [item.credential, item.time].filter(Boolean).join("  |  ");
        layout.need(14);
        layout.text("F2", 10, M, layout.y - 10, item.school, "0.1 0.11 0.14 rg");
        layout.y -= 13;
        if (when) layout.paragraph(when, 10, "F1", "0.15 0.16 0.18 rg", 3);
      });
    }
    layout.heading("Systems");
    layout.paragraph(resume.tools.join("  |  "), 10, "F1", "0.12 0.13 0.16 rg", 4);
    layout.heading("How he works with machines");
    layout.paragraph(resume.stance, 10.5, "F1", "0.1 0.11 0.14 rg", 4);
    if (resume.references && resume.references.length) {
      layout.heading("Reference");
      resume.references.forEach(function (person) {
        if (!person.name) return;
        const bits = [(person.title ? person.name + ", " + person.title + ", " + person.org : person.name + ", " + person.org)];
        if (person.phone) bits.push(person.phone);
        if (person.phone2) bits.push(person.phone2);
        if (person.email) bits.push(person.email);
        layout.paragraph(bits.join("  |  "), 10.5, "F1", "0.1 0.11 0.14 rg", 4);
      });
    }
    layout.paragraph(
      resume.youtubeLabel + "  |  " + resume.resumePath,
      9,
      "F1",
      "0.3 0.3 0.32 rg",
      0
    );

    const streams = layout.finish();
    const font1 = 3;
    const font2 = 4;
    const objects = [];
    objects.push("<< /Type /Catalog /Pages 2 0 R >>");
    const pageIds = streams.map(function (_, index) {
      return 5 + index * 2;
    });
    objects.push(
      "<< /Type /Pages /Count " + streams.length + " /Kids [" +
        pageIds.map(function (id) { return id + " 0 R"; }).join(" ") +
      "] >>"
    );
    objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
    objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
    streams.forEach(function (stream, index) {
      const pageId = pageIds[index];
      const contentId = pageId + 1;
      objects[pageId - 1] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + PAGE_W + " " + PAGE_H +
        "] /Contents " + contentId + " 0 R /Resources << /Font << /F1 " + font1 + " 0 R /F2 " + font2 + " 0 R >> >> >>";
      objects[contentId - 1] = "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream";
    });

    let out = "%PDF-1.4\n";
    const offsets = [0];
    objects.forEach(function (body, index) {
      offsets.push(out.length);
      out += (index + 1) + " 0 obj\n" + body + "\nendobj\n";
    });
    const xref = out.length;
    out += "xref\n0 " + (objects.length + 1) + "\n";
    out += "0000000000 65535 f \n";
    for (let i = 1; i <= objects.length; i += 1) {
      out += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
    }
    out += "trailer\n<< /Size " + (objects.length + 1) + " /Root 1 0 R /Info << /Title (Daniel Kelly Brown Resume) /Author (Daniel Kelly Brown) >> >>\n";
    out += "startxref\n" + xref + "\n%%EOF";

    const bytes = new Uint8Array(out.length);
    for (let i = 0; i < out.length; i += 1) bytes[i] = out.charCodeAt(i) & 0xff;
    return bytes;
  }

  function downloadResumePdf(resume) {
    const bytes = buildResumePdf(resume);
    const blob = new Blob([bytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = resume.pdfName || "Daniel-Kelly-Brown-Resume.pdf";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    return bytes;
  }

  root.SenseiResumePdf = {
    buildResumePdf: buildResumePdf,
    downloadResumePdf: downloadResumePdf
  };
})(typeof globalThis !== "undefined" ? globalThis : this);

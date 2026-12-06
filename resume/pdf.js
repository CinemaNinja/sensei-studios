/* Builds a letter-size PDF from RESUME. No external library.
   Edit copy in content.js, not here.

   Text is set in Helvetica with real character widths, so lines wrap
   where they should, dates sit on the right margin, and links are
   clickable. */

(function (root) {
  const PAGE_W = 612;
  const PAGE_H = 792;
  const M = 52;
  const RIGHT = PAGE_W - M;
  const WIDTH = RIGHT - M;
  const TOP = PAGE_H - 46;
  const BOTTOM = 50;

  const INK = "0.08 0.09 0.12";
  const BODY = "0.17 0.18 0.21";
  const MUTE = "0.43 0.45 0.49";
  const RULE = "0.85 0.86 0.88";
  const ACCENT = "0.72 0.12 0.10";

  /* Helvetica and Helvetica-Bold advance widths for characters 32 to 126. */
  const W_REG = [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
    1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
    333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
    556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584
  ];
  const W_BOLD = [
    278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
    975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
    333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
    611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584
  ];
  /* The few characters above 126 that resume copy uses: [regular, bold]. */
  const W_EXTRA = {
    0x85: [1000, 1000],
    0x91: [222, 278],
    0x92: [222, 278],
    0x93: [333, 500],
    0x94: [333, 500],
    0x95: [350, 350],
    0x96: [556, 556],
    0x97: [1000, 1000],
    0xB7: [278, 278]
  };
  const TO_WINANSI = {
    "\u2026": 0x85,
    "\u2018": 0x91,
    "\u2019": 0x92,
    "\u201C": 0x93,
    "\u201D": 0x94,
    "\u2022": 0x95,
    "\u2013": 0x96,
    "\u2014": 0x97
  };

  function codes(value) {
    const out = [];
    const text = String(value == null ? "" : value);
    for (let i = 0; i < text.length; i += 1) {
      const ch = text.charAt(i);
      const mapped = TO_WINANSI[ch];
      const code = mapped || text.charCodeAt(i);
      if (mapped || (code >= 0x20 && code <= 0x7E) || (code >= 0xA0 && code <= 0xFF)) out.push(code);
    }
    return out;
  }

  function widthOf(value, font, size, tracking) {
    const bold = font === "F2";
    const list = codes(value);
    let units = 0;
    list.forEach(function (code) {
      if (code >= 32 && code <= 126) units += (bold ? W_BOLD : W_REG)[code - 32];
      else if (W_EXTRA[code]) units += W_EXTRA[code][bold ? 1 : 0];
      else units += 556;
    });
    return (units * size) / 1000 + (tracking || 0) * list.length;
  }

  function pdfString(value) {
    return codes(value).map(function (code) {
      if (code === 0x28 || code === 0x29 || code === 0x5C) return "\\" + String.fromCharCode(code);
      if (code > 126) return "\\" + code.toString(8).padStart(3, "0");
      return String.fromCharCode(code);
    }).join("");
  }

  /* Rich text. A line of copy is a string, or a list of strings and
     pieces like { t: "text", b: true, i: true, href: "...", color: "r g b" }. */

  function pieces(value) {
    if (value == null) return [];
    if (typeof value === "string") return [{ t: value }];
    return value.map(function (piece) {
      return typeof piece === "string" ? { t: piece } : piece;
    });
  }

  function atoms(value, base) {
    const list = [];
    let glue = true;
    pieces(value).forEach(function (piece) {
      const font = piece.b ? "F2" : piece.i ? "F3" : base.font;
      const color = piece.color || (piece.href ? ACCENT : base.color);
      String(piece.t).split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          glue = false;
          return;
        }
        list.push({ text: part, font: font, color: color, href: piece.href || "", glue: glue });
        glue = true;
      });
    });
    return list;
  }

  function wrapRich(value, size, width, base) {
    const spaceW = widthOf(" ", base.font, size);
    const units = [];
    atoms(value, base).forEach(function (atom) {
      atom.w = widthOf(atom.text, atom.font, size);
      if (atom.glue && units.length) {
        const unit = units[units.length - 1];
        unit.atoms.push(atom);
        unit.w += atom.w;
      } else {
        units.push({ atoms: [atom], w: atom.w });
      }
    });

    const rows = [];
    let row = [];
    let rowW = 0;
    units.forEach(function (unit) {
      const add = row.length ? spaceW + unit.w : unit.w;
      if (row.length && rowW + add > width) {
        rows.push(row);
        row = [unit];
        rowW = unit.w;
      } else {
        row.push(unit);
        rowW += add;
      }
    });
    if (row.length) rows.push(row);

    return rows.map(function (rowUnits) {
      const runs = [];
      let current = null;
      let x = 0;
      rowUnits.forEach(function (unit, unitIndex) {
        unit.atoms.forEach(function (atom, atomIndex) {
          const spaced = unitIndex > 0 && atomIndex === 0;
          const same = current && current.font === atom.font && current.color === atom.color && current.href === atom.href;
          if (same) {
            current.text += (spaced ? " " : "") + atom.text;
            return;
          }
          if (current) {
            current.w = widthOf(current.text, current.font, size);
            x = current.x + current.w;
          }
          if (spaced) x += spaceW;
          current = { text: atom.text, font: atom.font, color: atom.color, href: atom.href, x: x, w: 0 };
          runs.push(current);
        });
      });
      if (current) current.w = widthOf(current.text, current.font, size);
      const last = runs[runs.length - 1];
      return { runs: runs, w: last ? last.x + last.w : 0 };
    });
  }

  function Layout() {
    this.pages = [];
    this.newPage();
  }

  Layout.prototype.newPage = function () {
    this.current = { commands: [], links: [] };
    this.pages.push(this.current);
    this.y = TOP;
    this.fresh = true;
  };

  Layout.prototype.need = function (height) {
    if (this.y - height < BOTTOM) this.newPage();
  };

  Layout.prototype.text = function (font, size, x, baseline, value, color, tracking) {
    const cmd = this.current.commands;
    cmd.push((color || INK) + " rg");
    cmd.push("BT");
    cmd.push("/" + font + " " + size + " Tf");
    if (tracking) cmd.push(tracking + " Tc");
    cmd.push("1 0 0 1 " + x.toFixed(2) + " " + baseline.toFixed(2) + " Tm");
    cmd.push("(" + pdfString(value) + ") Tj");
    if (tracking) cmd.push("0 Tc");
    cmd.push("ET");
    this.fresh = false;
  };

  Layout.prototype.textRight = function (font, size, baseline, value, color) {
    this.text(font, size, RIGHT - widthOf(value, font, size), baseline, value, color);
  };

  Layout.prototype.line = function (x1, y1, x2, y2, color, weight) {
    const cmd = this.current.commands;
    cmd.push((color || RULE) + " RG");
    cmd.push((weight || 0.5) + " w");
    cmd.push(x1.toFixed(2) + " " + y1.toFixed(2) + " m " + x2.toFixed(2) + " " + y2.toFixed(2) + " l S");
  };

  Layout.prototype.box = function (x, y, w, h, color) {
    const cmd = this.current.commands;
    cmd.push(color + " rg");
    cmd.push(x.toFixed(2) + " " + y.toFixed(2) + " " + w.toFixed(2) + " " + h.toFixed(2) + " re f");
  };

  /* Draws one wrapped row of runs with its baseline at `baseline`. */
  Layout.prototype.row = function (rowData, size, x, baseline) {
    rowData.runs.forEach(function (run) {
      const left = x + run.x;
      this.text(run.font, size, left, baseline, run.text, run.color);
      if (run.href) {
        this.line(left, baseline - 1.5, left + run.w, baseline - 1.5, run.color, 0.45);
        this.current.links.push({
          rect: [left - 1, baseline - 3, left + run.w + 1, baseline + size * 0.8],
          href: run.href
        });
      }
    }, this);
  };

  /* Draws wrapped rows from the current y. Returns nothing; moves y down. */
  Layout.prototype.rows = function (rowList, size, x, leading) {
    rowList.forEach(function (rowData) {
      this.row(rowData, size, x, this.y - size);
      this.y -= leading;
    }, this);
  };

  Layout.prototype.heading = function (value, follow) {
    this.need(27 + (follow || 14));
    if (!this.fresh) this.y -= 13;
    this.text("F2", 10.5, M, this.y - 10.5, String(value).toUpperCase(), INK, 1.1);
    this.y -= 15.5;
    this.line(M, this.y, RIGHT, this.y, RULE, 0.7);
    this.y -= 8;
  };

  function contactPieces(resume) {
    const list = [];
    (resume.contact || []).forEach(function (item, index) {
      if (index) list.push({ t: " | ", color: "0.66 0.68 0.72" });
      list.push(item.href ? { t: item.label, href: item.href, color: BODY } : { t: item.label, color: BODY });
    });
    return list;
  }

  function referencePieces(person) {
    const list = [];
    if (person.phone) list.push({ t: person.phone, href: person.phoneHref || "", color: BODY });
    if (person.email) {
      if (list.length) list.push({ t: " \u00b7 ", color: MUTE });
      list.push({ t: person.email, href: "mailto:" + person.email, color: BODY });
    }
    return list;
  }

  function buildResumePdf(resume) {
    const layout = new Layout();
    const base = { font: "F1", color: BODY };

    /* Name, titles, contact. */
    layout.text("F2", 25, M, layout.y - 22, String(resume.name).toUpperCase(), INK, 0.9);
    layout.y -= 31;
    layout.text("F2", 10.5, M, layout.y - 10.5, (resume.titles || []).join(" | "), ACCENT, 0.15);
    layout.y -= 17;
    layout.rows(wrapRich(contactPieces(resume), 9, WIDTH, { font: "F1", color: BODY }), 9, M, 12.5);
    layout.y -= 4;
    layout.line(M, layout.y, RIGHT, layout.y, INK, 1.3);
    layout.y -= 4;

    /* Summary. */
    layout.heading(resume.summaryTitle);
    layout.rows(wrapRich(resume.summary, 9.5, WIDTH, base), 9.5, M, 13.3);
    layout.y -= 1;

    /* Skills table. */
    const labelW = 124;
    const valueX = M + labelW;
    const valueW = RIGHT - valueX;
    layout.heading(resume.skillsTitle, 40);
    layout.text("F2", 8, M, layout.y - 8, resume.skillsHead[0], MUTE, 0.2);
    layout.text("F2", 8, valueX, layout.y - 8, resume.skillsHead[1], MUTE, 0.2);
    layout.y -= 13;
    layout.line(M, layout.y, RIGHT, layout.y, RULE, 0.5);
    resume.skills.forEach(function (item) {
      const rowsOut = wrapRich(item.value, 9.3, valueW, base);
      const height = rowsOut.length * 12.4 + 6.5;
      layout.need(height);
      layout.y -= 3.6;
      layout.text("F2", 9.3, M, layout.y - 9.3, item.label, INK);
      layout.rows(rowsOut, 9.3, valueX, 12.4);
      layout.y -= 2.9;
      layout.line(M, layout.y, RIGHT, layout.y, RULE, 0.4);
    });
    layout.y -= 2;

    /* Client roster, with a rule down the left edge. */
    layout.heading(resume.rosterTitle, 40);
    const rosterRows = resume.roster.map(function (group) {
      return wrapRich([{ t: group.label, b: true, color: INK }, " " + group.items], 9.4, WIDTH - 11, base);
    });
    const rosterHeight = rosterRows.reduce(function (sum, rowsOut) { return sum + rowsOut.length * 13; }, 0);
    layout.need(rosterHeight);
    layout.box(M, layout.y - rosterHeight + 1.5, 2, rosterHeight - 1, ACCENT);
    rosterRows.forEach(function (rowsOut) {
      layout.rows(rowsOut, 9.4, M + 11, 13);
    });
    layout.y -= 1;

    /* Experience. Each job stays together on one page. */
    layout.heading(resume.experienceTitle, 50);
    resume.experience.forEach(function (job, index) {
      const metaW = widthOf(job.meta, "F1", 8.8);
      const title = [{ t: job.role + ",", b: true, color: INK }, " "];
      title.push(job.orgHref ? { t: job.org, b: true, href: job.orgHref } : { t: job.org, b: true, color: INK });
      const titleRows = wrapRich(title, 10, WIDTH - metaW - 14, { font: "F2", color: INK });
      const bulletRows = (job.bullets || []).map(function (bullet) {
        return wrapRich(bullet, 9.5, WIDTH - 12, base);
      });
      let workRows = [];
      if (job.work && job.work.length) {
        const work = [{ t: resume.workLabel + " ", color: MUTE }];
        job.work.forEach(function (film, filmIndex) {
          if (filmIndex) work.push({ t: " | ", color: MUTE });
          work.push({ t: film.label, href: film.href });
        });
        workRows = wrapRich(work, 9, WIDTH - 12, base);
      }
      const bulletLines = bulletRows.reduce(function (sum, rowsOut) { return sum + rowsOut.length; }, 0);
      const height = titleRows.length * 13.6 + bulletLines * 12.7 + bulletRows.length * 1.2 + workRows.length * 12.6 + 2;
      layout.need(height);
      if (index && !layout.fresh) layout.y -= 6.5;

      layout.textRight("F1", 8.8, layout.y - 10, job.meta, MUTE);
      layout.rows(titleRows, 10, M, 13.6);
      layout.y -= 1;
      bulletRows.forEach(function (rowsOut) {
        layout.text("F1", 9.5, M + 2, layout.y - 9.5, "\u2022", MUTE);
        layout.rows(rowsOut, 9.5, M + 12, 12.7);
        layout.y -= 1.2;
      });
      if (workRows.length) layout.rows(workRows, 9, M + 12, 12.6);
    });
    layout.y -= 2;

    /* Credits. */
    layout.heading(resume.creditsTitle, 20);
    resume.credits.forEach(function (credit) {
      const marked = pieces(credit).map(function (piece) {
        return piece.b && !piece.color ? { t: piece.t, b: true, color: INK, href: piece.href } : piece;
      });
      const rowsOut = wrapRich(marked, 9.5, WIDTH - 12, base);
      layout.need(rowsOut.length * 12.7);
      layout.text("F1", 9.5, M + 2, layout.y - 9.5, "\u2022", MUTE);
      layout.rows(rowsOut, 9.5, M + 12, 12.7);
      layout.y -= 1.2;
    });
    layout.y -= 1;

    /* Education. */
    layout.heading(resume.educationTitle, 28);
    resume.education.forEach(function (item) {
      layout.need(28);
      layout.textRight("F1", 8.8, layout.y - 10, item.time, MUTE);
      layout.text("F2", 10, M, layout.y - 10, item.school, INK);
      layout.y -= 14;
      layout.rows(wrapRich(item.detail, 9.5, WIDTH, base), 9.5, M, 12.7);
    });
    layout.y -= 2;

    /* References table. The heading and the rows stay together. */
    const people = (resume.references || []).filter(function (person) { return person.name; });
    if (people.length) {
      const contactX = M + 236;
      layout.heading(resume.referencesTitle, 14 + people.length * 15.2);
      layout.text("F2", 8, M, layout.y - 8, resume.referencesHead[0], MUTE, 0.2);
      layout.text("F2", 8, contactX, layout.y - 8, resume.referencesHead[1], MUTE, 0.2);
      layout.y -= 13;
      layout.line(M, layout.y, RIGHT, layout.y, RULE, 0.5);
      people.forEach(function (person) {
        layout.y -= 3.4;
        layout.text("F2", 9.3, M, layout.y - 9.3, person.name, INK);
        const rowsOut = wrapRich(referencePieces(person), 9.3, RIGHT - contactX, base);
        if (rowsOut.length) layout.row(rowsOut[0], 9.3, contactX, layout.y - 9.3);
        layout.y -= 11.8;
        layout.line(M, layout.y, RIGHT, layout.y, RULE, 0.4);
      });
    }

    /* Footer on every page, once the page count is known. */
    const total = layout.pages.length;
    layout.pages.forEach(function (page, index) {
      layout.current = page;
      layout.line(M, 40, RIGHT, 40, RULE, 0.5);
      layout.text("F1", 7.8, M, 28, resume.footer, MUTE);
      layout.textRight("F1", 7.8, 28, "Page " + (index + 1) + " of " + total, MUTE);
    });

    /* Assemble the file. */
    const objects = [];
    const firstPage = 6;
    const pageIds = layout.pages.map(function (_, index) { return firstPage + index * 2; });
    objects.push("<< /Type /Catalog /Pages 2 0 R >>");
    objects.push(
      "<< /Type /Pages /Count " + total + " /Kids [" +
        pageIds.map(function (id) { return id + " 0 R"; }).join(" ") +
      "] >>"
    );
    objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>");
    layout.pages.forEach(function (page, index) {
      const pageId = pageIds[index];
      const contentId = pageId + 1;
      const stream = page.commands.join("\n");
      const annots = page.links.map(function (link) {
        return "<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [" +
          link.rect.map(function (n) { return n.toFixed(2); }).join(" ") +
          "] /A << /Type /Action /S /URI /URI (" + pdfString(link.href) + ") >> >>";
      });
      objects[pageId - 1] =
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + PAGE_W + " " + PAGE_H + "]" +
        " /Contents " + contentId + " 0 R" +
        " /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >>" +
        (annots.length ? " /Annots [" + annots.join(" ") + "]" : "") +
        " >>";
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

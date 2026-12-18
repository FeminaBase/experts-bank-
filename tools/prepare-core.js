/* تحويل ملف CSV المصدَّر من Google Sheets إلى ملف data.js آمن للنشر.
   يحذف الاسم الحقيقي والبريد الإلكتروني، ويحسب "الاسم المعروض" حسب اختيار الخبيرة. */
(function (root) {
  "use strict";

  function parseCSV(text) {
    text = String(text).replace(/^﻿/, "");
    const rows = []; let row = []; let cell = ""; let q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += c;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(v => v.trim() !== ""));
  }

  function norm(s) {
    return String(s || "")
      .replace(/[ً-ٰٟـ]/g, "")
      .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
      .replace(/[*:؟?().,،\-–—_"'«»]/g, " ")
      .replace(/\s+/g, " ").trim().toLowerCase();
  }

  function findCol(headers, candidates) {
    const H = headers.map(norm);
    for (const c of candidates || []) { const i = H.indexOf(norm(c)); if (i >= 0) return i; }
    for (const c of candidates || []) { const n = norm(c); const i = H.findIndex(h => n && h.startsWith(n)); if (i >= 0) return i; }
    return -1;
  }

  const split = v => String(v || "").split(/\s*[,،;]\s*/).map(s => s.trim()).filter(Boolean);

  function hash(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return h.toString(36).slice(-6);
  }

  function parseDate(v, order) {
    const m = String(v || "").match(/(\d{1,4})[\/.\-](\d{1,2})[\/.\-](\d{1,4})/);
    if (!m) return "";
    let y, mo, d;
    if (m[1].length === 4) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else if (order === "DMY") { d = +m[1]; mo = +m[2]; y = +m[3]; }
    else { mo = +m[1]; d = +m[2]; y = +m[3]; }
    if (!y || mo < 1 || mo > 12 || d < 1 || d > 31) return "";
    return y + "-" + String(mo).padStart(2, "0") + "-" + String(d).padStart(2, "0");
  }

  function driveImage(url) {
    const m = String(url || "").match(/(?:id=|\/d\/)([\w-]{10,})/);
    return m ? "https://drive.google.com/thumbnail?id=" + m[1] + "&sz=w400" : "";
  }

  function build(csvText, cfg) {
    const rows = parseCSV(csvText);
    if (!rows.length) throw new Error("الملف فارغ");
    const headers = rows[0];
    const cols = {}; const missing = [];
    for (const k in cfg.columns) { cols[k] = findCol(headers, cfg.columns[k]); if (cols[k] < 0) missing.push(k); }
    const works = (cfg.works || []).map(w => ({
      title: findCol(headers, w.title), type: findCol(headers, w.type),
      year: findCol(headers, w.year), link: findCol(headers, w.link), summary: findCol(headers, w.summary)
    }));
    const countryOf = v => {
      const n = norm(v);
      for (const c of cfg.countries || []) if (c.aliases.some(a => norm(a) === n || n.includes(norm(a)))) return c.name;
      return String(v || "").trim();
    };
    const listed = new Set((cfg.countries || []).map(c => c.name));
    const out = []; let skipped = 0; let noConsent = 0; let noAI = 0;
    const consentCols = cols.consentStore >= 0 && cols.consentPublish >= 0;
    const said = (v) => /^(نعم|yes)/i.test(v);
    rows.slice(1).forEach((r, idx) => {
      const g = k => (cols[k] >= 0 ? String(r[cols[k]] || "").trim() : "");
      // الموافقة: لا يُنشر إلا ملف من وافقت صراحةً على الحفظ والنشر
      if (!consentCols || !said(g("consentStore")) || !said(g("consentPublish"))) { noConsent++; return; }
      const aiOk = !(cols.consentAI >= 0 && !said(g("consentAI")));
      if (!aiOk) noAI++;
      const pseudo = /مستعار/.test(g("nameChoice")) || (!g("nameChoice") && g("pseudonym"));
      let name = pseudo ? g("pseudonym") : (cfg.allowRealNames ? g("fullName") : "");
      if (!name) name = "خبيرة " + (idx + 1);
      const country = countryOf(g("country"));
      if (cfg.onlyListedCountries && listed.size && !listed.has(country)) { skipped++; return; }
      out.push({
        id: "e" + hash(g("timestamp") + "|" + g("fullName") + "|" + idx),
        name: name,
        country: country,
        bio: g("bio"),
        photo: pseudo ? "" : driveImage(g("photo")),
        role: g("role"),
        fields: split(g("fields")),
        languages: split(g("languages")),
        aiInterest: g("aiInterest"),
        engagement: split(g("engagement")),
        works: works.map(w => ({
          title: w.title >= 0 ? String(r[w.title] || "").trim() : "",
          type: w.type >= 0 ? String(r[w.type] || "").trim() : "",
          year: w.year >= 0 ? String(r[w.year] || "").trim() : "",
          summary: w.summary >= 0 ? String(r[w.summary] || "").trim() : "",
          link: w.link >= 0 && /^https?:\/\//.test(String(r[w.link] || "").trim()) ? String(r[w.link]).trim() : ""
        })).filter(w => w.title),
        updated: parseDate(g("timestamp"), cfg.dateOrder),
        verified: /^(نعم|yes|y|✓|true|1)$/i.test(g("verified")),
        ai: aiOk
      });
    });
    return { records: out, missing: missing, skipped: skipped, noConsent: noConsent, noAI: noAI, consentCols: consentCols, total: rows.length - 1 };
  }

  function toDataJs(records, isSample) {
    const meta = { generated: new Date().toLocaleDateString("en-CA"), sample: !!isSample };
    return "/* ملف مولَّد تلقائيًا بأداة tools/prepare.html — لا يحتوي أسماء حقيقية لمن اخترن الاسم المستعار، ولا أي بريد إلكتروني. */\n" +
      "window.EXPERTS_META = " + JSON.stringify(meta) + ";\n" +
      "window.EXPERTS = [\n" + records.map(r => "  " + JSON.stringify(r)).join(",\n") + "\n];\n";
  }

  function buildLibrary(csvText, cfg) {
    const rows = parseCSV(csvText); const headers = rows[0] || [];
    const lc = cfg.libraryColumns || {}; const cols = {}; const missing = [];
    for (const k in lc) { cols[k] = findCol(headers, lc[k]); if (cols[k] < 0 && k !== "linkAr" && k !== "lang" && k !== "layers") missing.push(k); }
    const items = rows.slice(1).map((r, i) => {
      const g = k => (cols[k] >= 0 ? String(r[cols[k]] || "").trim() : "");
      const link = g("link");
      return { id: "lib-" + hash(g("title") + "|" + g("org") + "|" + i), title: g("title"), org: g("org"), year: g("year"), type: g("type"),
        scope: g("scope"), fields: split(g("fields")), link: /^https?:\/\//.test(link) ? link : "", summary: g("summary"), linkAr: /^https?:\/\//.test(g("linkAr")) ? g("linkAr") : "", lang: g("lang"),
        layers: [...new Set((g("layers") || "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).match(/[1-4]/g) || [])].map(Number),
        findings: g("findings").split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
          const m = l.match(/^(.*?)\s*\(([^()]*)\)\s*$/);
          return m ? { text: m[1], ref: m[2] } : { text: l, ref: "" };
        }) };
    }).filter(x => x.title);
    return { items, missing, total: rows.length - 1 };
  }
  function toLibraryJs(items) {
    return "/* مكتبة تقارير المنظمات — ملف مولَّد بأداة tools/prepare.html من library/library.csv */\n" +
      "window.LIBRARY = [\n" + items.map(x => "  " + JSON.stringify(x)).join(",\n") + "\n];\n";
  }

  root.Prepare = { parseCSV, build, toDataJs, buildLibrary, toLibraryJs, norm };
})(typeof window !== "undefined" ? window : globalThis);

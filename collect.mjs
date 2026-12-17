// جامع المكتبة الأسبوعي — يضيف تقارير جديدة من جهات موثوقة فقط إلى library/library.csv ثم يعيد توليد library.js
// يعمل على Node 20 دون أي حزم إضافية. يُشغَّل من GitHub Actions (انظري .github/workflows/collect-library.yml) أو يدويًا:
//   RELIEFWEB_APPNAME=اسم-تطبيقكم node tools/collect.mjs
// اختياري: ANTHROPIC_API_KEY لترجمة العنوان والملخص إلى العربية واستخراج أبرز النتائج.
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CSV = path.join(ROOT, "library/library.csv");
const QUEUE = path.join(ROOT, "library/review-queue.csv");   // التقارير الجديدة تنتظر هنا مراجعة الفريق قبل نشرها
const DAYS = Number(process.env.COLLECT_DAYS || 8);
const MAX_NEW = Number(process.env.COLLECT_MAX || 15);
const APPNAME = process.env.RELIEFWEB_APPNAME;

// قائمة الجهات الموثوقة فقط. لا يُضاف أي تقرير من جهة خارج هذه القائمة.
const TRUSTED = ["UN Women", "UNDP", "UNFPA", "UNICEF", "OCHA", "WHO", "World Bank", "ESCWA", "UNHCR", "ILO",
  "UNESCO", "ITU", "OHCHR", "IOM", "WFP", "FAO", "UNOPS", "UN RC/HC Yemen", "UN RC Jordan",
  // منظمات ومراكز بحثية محلية وإقليمية عملت على اليمن والأردن (أسماؤها المختصرة كما في ReliefWeb؛ راجعيها عند أول تشغيل)
  "ARDD", "JNCW", "JOSA", "Sana'a Center", "Mwatana", "YPC", "ACAPS", "Amnesty", "HRW", "IMS", "WILPF", "SMEX",
  "Oxfam", "CARE", "Saferworld", "IRC", "NRC", "Search for Common Ground", "Chatham House",
  // ممولون وجهات تعاون دولي
  "GIZ", "EU", "ECHO", "FCDO", "JICA", "IFAD", "Sida", "Govt. Netherlands", "Govt. Canada"];
const COUNTRIES = { yem: "اليمن", jor: "الأردن" };
const QUERY = '(women OR gender OR girls OR "gender-based violence" OR "digital" OR "artificial intelligence" OR technology)';

if (!APPNAME) { console.error("RELIEFWEB_APPNAME غير موجود. راجعي README: قسم «الجامع الأسبوعي»."); process.exit(1); }

// تحميل أدوات prepare-core نفسها التي يستعملها الموقع
const ctx = { window: {} }; ctx.globalThis = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "config.js"), "utf8"), ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "tools/prepare-core.js"), "utf8"), ctx);
const P = ctx.window.Prepare || ctx.Prepare, CFG = ctx.window.SITE_CONFIG;

const csvText = fs.readFileSync(CSV, "utf8");
const rows = P.parseCSV(csvText);
const header = rows[0].map(h => h.replace(/^﻿/, ""));
const linkCol = header.findIndex(h => h.startsWith("الرابط"));
const known = new Set(rows.slice(1).map(r => (r[linkCol] || "").trim().replace(/\/$/, "")));
if (fs.existsSync(QUEUE)) P.parseCSV(fs.readFileSync(QUEUE, "utf8")).slice(1).forEach(r => known.add((r[linkCol] || "").trim().replace(/\/$/, "")));

const since = new Date(Date.now() - DAYS * 864e5).toISOString().slice(0, 19) + "+00:00";
const body = {
  query: { value: QUERY, fields: ["title", "body"], operator: "AND" },
  filter: { operator: "AND", conditions: [
    { field: "country.iso3", value: Object.keys(COUNTRIES), operator: "OR" },
    { field: "source.shortname", value: TRUSTED, operator: "OR" },
    { field: "date.created", value: { from: since } },
    { field: "format.name", value: ["Analysis", "Assessment", "Evaluation and Lessons Learned", "Manual and Guideline", "Situation Report", "News and Press Release"], operator: "OR" },
  ] },
  fields: { include: ["title", "url_alias", "origin", "date.original", "date.created", "source.shortname", "country.iso3", "format.name", "body", "file.url"] },
  sort: ["date.created:desc"], limit: 50,
};
const res = await fetch("https://api.reliefweb.int/v2/reports?appname=" + encodeURIComponent(APPNAME), {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
if (!res.ok) { console.error("ReliefWeb:", res.status, await res.text()); process.exit(1); }
const data = (await res.json()).data || [];

const fieldsFor = t => {
  const f = ["النوع الاجتماعي وحماية النساء"];
  if (/artificial intelligence|\bAI\b|digital|technolog|online|internet/i.test(t)) f.push("الذكاء الاصطناعي والتكنولوجيا");
  if (/climate|water|drought|flood/i.test(t)) f.push("المناخ والعدالة البيئية");
  if (/peace|conflict|mediation/i.test(t)) f.push("بناء السلام وحل النزاعات");
  return f.join("، ");
};
const strip = s => String(s || "").replace(/[#*_>\[\]()|`]/g, " ").replace(/\s+/g, " ").trim();

async function arabize(title, text, org) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const prompt = `أنت مساعدة لمكتبة بحوث عربية. هذا تقرير من ${org}.\nالعنوان: ${title}\nالنص (مقتطف):\n${text.slice(0, 6000)}\n\n` +
    `أعيدي JSON فقط بالشكل {"summary":"ملخص عربي في جملتين","findings":["نتيجة 1 (المصدر: نص الصفحة)", "..."]}. ` +
    `النتائج 2 إلى 4، كل واحدة مأخوذة حرفيًا في معناها من النص أعلاه فقط، دون أي إضافة من خارجه.`;
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5", max_tokens: 1200,
        messages: [{ role: "user", content: prompt }] }) });
    const j = await r.json();
    const t = (j.content || []).map(c => c.text || "").join("");
    const o = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1));
    return { summary: String(o.summary || ""), findings: (o.findings || []).map(String) };
  } catch (e) { console.warn("تعذرت الترجمة:", e.message); return null; }
}

const q = v => /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
const added = [];
for (const d of data) {
  if (added.length >= MAX_NEW) break;
  const f = d.fields || {};
  const orgs = (f.source || []).map(s => s.shortname).filter(s => TRUSTED.includes(s));
  if (!orgs.length) continue;                                  // حماية ثانية: جهة موثوقة فقط
  const link = (f.origin || f.url_alias || "").trim().replace(/\/$/, "");
  if (!link || known.has(link) || known.has((f.url_alias || "").replace(/\/$/, ""))) continue;
  const text = strip(f.body);
  if (text.length < 200) continue;                             // نتجاهل الأخبار القصيرة جدًا
  const ar = await arabize(f.title, text, orgs.join("، "));
  const scope = [...new Set((f.country || []).map(c => COUNTRIES[c.iso3]).filter(Boolean))].join("، ");
  const year = String(f.date?.original || f.date?.created || "").slice(0, 4);
  const type = (f.format || [])[0]?.name === "News and Press Release" ? "بيان صحفي" : "تقرير";
  const rec = {
    "العنوان": f.title, "الجهة": orgs.join("، "), "السنة": year, "النوع": type, "النطاق الجغرافي": scope,
    "المجالات": fieldsFor(f.title + " " + text), "الرابط": link,
    "الملخص": ar ? ar.summary : text.slice(0, 400) + "…",
    "أبرز النتائج": ar ? ar.findings.join("\n") : "",
  };
  added.push(header.map(h => q(String(rec[h] ?? ""))).join(","));
  known.add(link);
}

if (!added.length) { console.log("لا تقارير جديدة هذا الأسبوع."); process.exit(0); }
// لا يُنشر شيء تلقائيًا: نضيف التقارير إلى قائمة المراجعة فقط. بعد أن يراجعها الفريق وينقل المقبول منها
// إلى library/library.csv، يُعاد توليد library.js بأداة التحضير.
const qText = fs.existsSync(QUEUE) ? fs.readFileSync(QUEUE, "utf8").replace(/\s*$/, "\n") : header.map(q).join(",") + "\n";
fs.writeFileSync(QUEUE, qText + added.join("\n") + "\n");
console.log(`أُضيف ${added.length} تقريرًا إلى قائمة المراجعة library/review-queue.csv. لم يُنشر شيء بعد.`);

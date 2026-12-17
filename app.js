/* منطق الموقع: البحث والفلاتر والبطاقات وصفحة الخبيرة وطلب التواصل.
   البيانات تأتي من data.js والإعدادات من config.js. */
{
  const C = window.SITE_CONFIG || {};
  const D = window.EXPERTS || [];
  const META = window.EXPERTS_META || {};
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = s => String(s || "").replace(/[ً-ٰٟـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").toLowerCase();
  const fmtDate = d => { if (!d) return ""; const [y, m, dd] = d.split("-").map(Number); try { return new Date(y, m - 1, dd).toLocaleDateString("ar", { year: "numeric", month: "long", day: "numeric" }); } catch (e) { return d; } };
  const initial = n => (String(n).trim()[0] || "؟");
  const workTypes = e => [...new Set(e.works.map(w => w.type).filter(Boolean))];

  // كل الأعمال في قائمة واحدة (تستخدمها صفحة البحوث والبحث الذكي)
  const W = [];
  D.forEach(e => e.works.forEach((w, i) => W.push({ ...w, id: e.id + "-" + (i + 1), expert: e, fields: e.fields, src: "expert" })));
  (window.LIBRARY || []).forEach(x => W.push({ ...x, expert: null, src: "lib" }));
  // لغة العمل الأصلية: من عمود اللغة إن وُجد، وإلا من حروف العنوان
  W.forEach(w => {
    const orig = w.lang || (/[\u0600-\u06FF]/.test(w.title) ? "بالعربية" : "بالإنجليزية");
    w.langs = w.linkAr && orig !== "بالعربية" ? [orig, "بالعربية"] : [orig];
    w.lang = w.langs.length > 1 ? orig + " + نسخة عربية" : orig;
  });
  window.ALL_WORKS = W;

  // نص ثابت من الإعدادات
  document.title = C.siteName || document.title;
  $("brand").textContent = C.siteName || "";
  $("tagline").textContent = C.tagline || "";
  $("about-team").textContent = C.teamName || "";
  $("foot-team").textContent = (C.siteName || "") + " — " + (C.teamName || "");
  $("foot-updated").textContent = META.generated ? "آخر تحديث للبيانات: " + fmtDate(META.generated) : "";
  $("notice").hidden = !META.sample;
  $("f-ver").closest("label").hidden = !!META.sample;   // لا معنى لفلتر «موثّقة» على بيانات تجريبية

  // خيارات الفلاتر من البيانات نفسها
  const options = getter => {
    const n = new Map();
    D.forEach(e => [].concat(getter(e)).filter(Boolean).forEach(v => n.set(v, (n.get(v) || 0) + 1)));
    return [...n.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]);
  };
  const F = {
    field: { el: $("f-field"), get: e => e.fields },
    country: { el: $("f-country"), get: e => e.country },
    lang: { el: $("f-lang"), get: e => e.languages },
    work: { el: $("f-work"), get: workTypes },
    ai: { el: $("f-ai"), get: e => e.aiInterest }
  };
  for (const k in F) {
    const opts = options(F[k].get);
    F[k].el.innerHTML = '<option value="">الكل</option>' + opts.map(o => `<option>${esc(o)}</option>`).join("");
    F[k].el.addEventListener("change", renderList);
  }
  $("about-fields").innerHTML = options(e => e.fields).map(f => `<li>${esc(f)}</li>`).join("");
  $("q").addEventListener("input", renderList);
  $("f-ver").addEventListener("change", renderList);
  $("reset").addEventListener("click", () => { for (const k in F) F[k].el.value = ""; $("q").value = ""; $("f-ver").checked = false; renderList(); });

  const haystack = e => norm([e.name, e.country, e.bio, e.role, e.aiInterest, ...e.fields, ...e.languages, ...e.engagement, ...e.works.map(w => w.title + " " + w.type)].join(" "));
  D.forEach(e => { e._h = haystack(e); });

  const avatar = (e, big) => `<span class="av${big ? " big" : ""}" aria-hidden="true">${e.photo ? `<img src="${esc(e.photo)}" alt="" onerror="this.replaceWith(document.createTextNode('${esc(initial(e.name))}'))">` : esc(initial(e.name))}</span>`;
  const isVer = e => e.verified && !META.sample;   // لا تظهر «موثّقة» على الأمثلة التجريبية
  const badges = e => `<div class="badges">${isVer(e) ? '<span class="badge ver" title="تحقق الفريق من هوية الخبيرة ومن صحة الأعمال المذكورة في ملفها، وليس اعتمادًا شاملًا لكل خبراتها">✓ موثّقة من الفريق</span>' : ""}${META.sample ? '<span class="badge ex">مثال</span>' : ""}</div>`;

  function renderList() {
    const words = norm($("q").value).split(/\s+/).filter(Boolean);
    const sel = {}; for (const k in F) sel[k] = F[k].el.value;
    const list = D.filter(e =>
      words.every(w => e._h.includes(w)) &&
      Object.keys(F).every(k => !sel[k] || [].concat(F[k].get(e)).includes(sel[k])) &&
      (!$("f-ver").checked || isVer(e)));
    $("count").textContent = list.length === D.length ? `${D.length} خبيرة` : `${list.length} من ${D.length} خبيرة`;
    $("cards").innerHTML = list.length ? list.map(e => `
      <a class="card" href="#expert-${esc(e.id)}">
        <div class="head">${avatar(e)}<div><div class="name">${esc(e.name)}</div><div class="meta">${esc([e.role, e.country].filter(Boolean).join(" · "))}</div></div></div>
        ${badges(e)}
        <ul class="chips">${e.fields.slice(0, 3).map(f => `<li>${esc(f)}</li>`).join("")}</ul>
        <p class="bio">${esc(e.bio)}</p>
        <div class="foot-c"><span>${e.works.length ? e.works.length + (e.works.length === 1 ? " عمل منشور" : " أعمال منشورة") : "لا أعمال مضافة بعد"}</span><span>عرض الملف ←</span></div>
      </a>`).join("") : '<div class="empty">لا توجد نتائج. جرّبي كلمة أخرى أو امسحي الفلاتر.</div>';
  }

  function renderProfile(id) {
    const e = D.find(x => x.id === id);
    if (!e) { $("profile").innerHTML = '<a class="back" href="#">→ العودة إلى الخبيرات</a><div class="empty">لم نجد هذا الملف.</div>'; return; }
    const row = (t, v) => v && v.length ? `<div><dt>${t}</dt><dd>${Array.isArray(v) ? `<ul class="chips">${v.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : esc(v)}</dd></div>` : "";
    $("profile").innerHTML = `
      <a class="back" href="#">→ العودة إلى الخبيرات</a>
      <div class="pro">
        <article class="panel">
          <div class="head">${avatar(e, true)}<div><h2>${esc(e.name)}</h2><div class="meta">${esc([e.role, e.country].filter(Boolean).join(" · "))}</div></div></div>
          <div style="margin-top:12px">${badges(e)}</div>
          <h3>نبذة</h3><p>${esc(e.bio)}</p>
          <h3>الأعمال</h3>
          ${e.works.length ? `<ul class="works">${e.works.map(w => `<li><div class="k">${esc([w.type, w.year].filter(Boolean).join(" · "))}</div><div class="t">${w.link ? `<a href="${esc(w.link)}" target="_blank" rel="noopener">${esc(w.title)}</a>` : esc(w.title)}</div>${w.summary ? `<p class="s">${esc(w.summary)}</p>` : ""}</li>`).join("")}</ul>` : '<p class="small">لم تُضف أعمال بعد.</p>'}
        </article>
        <aside class="panel side">
          <dl>
            ${row("مجالات الخبرة", e.fields)}
            ${row("لغات العمل", e.languages)}
            ${row("أشكال المشاركة التي تقبلها", e.engagement)}
            ${row("الاهتمام بقضايا الذكاء الاصطناعي والتكنولوجيا", e.aiInterest)}
            ${row("آخر تحديث للملف", fmtDate(e.updated))}
          </dl>
          <div class="cta">
            <button type="button" class="primary" id="ask">طلب تواصل عبر الفريق</button>
            <p class="small">لا نعرض بيانات التواصل الشخصية. يصل طلبكم إلى الفريق، ونحن نتواصل مع الخبيرة.</p>
          </div>
        </aside>
      </div>`;
    $("ask").addEventListener("click", () => openContact(e));
  }

  // صفحة البحوث والأعمال
  const fill = (el, vals) => { el.innerHTML = '<option value="">الكل</option>' + vals.map(o => `<option>${esc(o)}</option>`).join(""); el.addEventListener("change", renderResearch); };
  fill($("r-type"), [...new Set(W.map(w => w.type).filter(Boolean))]);
  fill($("r-field"), options(e => e.fields));
  fill($("r-lang"), ["بالعربية", "بالإنجليزية", "بالفرنسية", "بالإسبانية", "بالروسية", "بالصينية", "بالألمانية", "بالإيطالية", "بالتركية", "باليابانية"].filter(l => W.some(w => w.langs.includes(l))));
  const LAYERS = { 1: "أدلة مباشرة على حوكمة الذكاء الاصطناعي", 2: "الذكاء الاصطناعي والنوع الاجتماعي", 3: "الحقوق الرقمية والتكنولوجيا", 4: "أدلة سياقية وبنيوية" };
  $("r-layer").innerHTML = '<option value="">الكل</option>' + Object.entries(LAYERS).map(([k, v]) => `<option value="${k}">${k}. ${esc(v)} (${W.filter(w => (w.layers || []).includes(+k)).length})</option>`).join("");
  $("r-layer").addEventListener("change", renderResearch);
  $("r-src").addEventListener("change", renderResearch);
  $("r-q").addEventListener("input", renderResearch);
  function renderResearch() {
    const words = norm($("r-q").value).split(/\s+/).filter(Boolean);
    const t = $("r-type").value, f = $("r-field").value, src = $("r-src").value, lg = $("r-lang").value, ly = +$("r-layer").value;
    const list = W.filter(w => (!t || w.type === t) && (!lg || w.langs.includes(lg)) && (!f || w.fields.includes(f)) && (!src || w.src === src) && (!ly || (w.layers || []).includes(ly)) &&
      words.every(x => norm(w.title + " " + w.summary + " " + w.type).includes(x)))
      .sort((a, b) => (b.year || 0) - (a.year || 0));
    $("r-count").textContent = list.length === W.length ? `${W.length} عملًا` : `${list.length} من ${W.length} عملًا`;
    $("r-list").innerHTML = list.length ? list.map(w => `
      <article class="work" id="work-${esc(w.id)}">
        <div class="k">${esc([w.type, w.year, w.lang].filter(Boolean).join(" · "))}</div>
        <h3>${w.link ? `<a href="${esc(w.link)}" target="_blank" rel="noopener"><bdi>${esc(w.title)}</bdi></a>` : `<bdi>${esc(w.title)}</bdi>`}</h3>
        ${w.summary ? `<p>${esc(w.summary)}</p>` : ""}
        ${w.linkAr ? `<p class="arlink"><a href="${esc(w.linkAr)}" target="_blank" rel="noopener">اقرئي النسخة العربية ↗</a></p>` : ""}
        ${(w.findings || []).length ? `<details class="fnd"><summary>أبرز النتائج من النص الكامل (${w.findings.length})</summary><p class="vstat">حالة التحقق: مستخرجة آليًا من النص الكامل، بانتظار مراجعة بشرية. أرقام الصفحات تقريبية.</p><ul>${w.findings.map(f => `<li>${esc(f.text)}${f.ref ? ` <span class="ref">${esc(f.ref)}</span>` : ""}</li>`).join("")}</ul></details>` : ""}
        ${w.expert ? `<div class="by">إعداد: <a href="#expert-${esc(w.expert.id)}">${esc(w.expert.name)}</a> · ${esc(w.expert.country)}</div>`
          : `<div class="by"><span class="badge lib">تقرير منظمة</span> ${esc(w.org)}${w.scope ? " · " + esc(w.scope) : ""}</div>`}
        ${(w.layers || []).length ? `<div class="lyr">${w.layers.map(n => `<span class="ly ly${n}" title="تصنيف أولي بانتظار مراجعة الفريق">${n}. ${esc(LAYERS[n])}</span>`).join("")}</div>` : ""}
      </article>`).join("") : '<div class="empty">لا توجد أعمال مطابقة.</div>';
  }

  // طلب التواصل
  const reqTypes = ["استشارة", "اجتماع أو مقابلة", "المشاركة في لجنة أو مشاورة", "مراجعة سياسة أو وثيقة", "تدريب أو ورشة عمل", "التحدث في فعالية", "غير ذلك"];
  $("c-type").innerHTML = reqTypes.map(t => `<option>${esc(t)}</option>`).join("");
  let current = null;
  function openContact(e) {
    if (C.contactFormUrl) { window.open(C.contactFormUrl, "_blank", "noopener"); return; }
    current = e;
    $("c-who").textContent = "الخبيرة: " + e.name + " (رقم الملف " + e.id + ")";
    $("c-done").hidden = true;
    const d = $("contact"); if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  }
  $("c-close").addEventListener("click", () => $("contact").close());
  $("contact-form").addEventListener("submit", ev => {
    ev.preventDefault();
    const body = [`طلب تواصل مع: ${current.name} (رقم الملف ${current.id})`, `الجهة: ${$("c-org").value}`, `بريد الجهة: ${$("c-mail").value}`, `نوع الطلب: ${$("c-type").value}`, "", $("c-msg").value].join("\n");
    $("c-text").value = body;
    $("c-team").textContent = C.teamEmail || "";
    $("c-mailto").href = "mailto:" + encodeURIComponent(C.teamEmail || "") + "?subject=" + encodeURIComponent("طلب تواصل — " + current.name) + "&body=" + encodeURIComponent(body);
    $("c-done").hidden = false;
  });
  $("c-copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("c-text").value); $("c-copy").textContent = "تم النسخ"; }
    catch (e) { $("c-text").select(); }
  });

  // لوحة الأرقام
  const works = D.reduce((s, e) => s + e.works.length, 0);
  const stats = [
    { v: D.length, l: META.sample ? "خبيرة (أمثلة تجريبية)" : "خبيرة في المنصة" },
    { v: options(e => e.country).length, l: "دولة" },
    { v: options(e => e.fields).length, l: "مجالًا مغطّى" },
    { v: works, l: META.sample ? "عملًا للخبيرات (تجريبية)" : "عملًا للخبيرات" },
    { v: (window.LIBRARY || []).length, l: "تقريرًا علنيًا في المكتبة" },
    ...(C.impact || []).map(d => ({ v: d.value, l: d.label }))   // أرقام أثر حقيقية وموثقة فقط
  ];
  $("stats").innerHTML = stats.map(s => `<div class="stat${s.demo ? " demo" : ""}"><b>${esc(s.v)}</b><span>${esc(s.l)}</span>${s.demo ? "<i> · تجريبي</i>" : ""}</div>`).join("");
  $("demo-note").hidden = false;

  // التنقل بين الصفحات
  function route() {
    const h = location.hash.slice(1);
    const view = h === "about" ? "about" : h === "research" ? "research" : h === "governance" ? "gov" : h.startsWith("expert-") ? "profile" : "list";
    $("view-list").hidden = view !== "list";
    $("view-profile").hidden = view !== "profile";
    $("view-about").hidden = view !== "about";
    $("view-research").hidden = view !== "research";
    $("view-gov").hidden = view !== "gov";
    $("nav-gov").toggleAttribute("aria-current", view === "gov"); if (view === "gov") $("nav-gov").setAttribute("aria-current", "page");
    $("hero").hidden = view !== "list";
    $("nav-list").toggleAttribute("aria-current", view === "list"); if (view === "list") $("nav-list").setAttribute("aria-current", "page");
    $("nav-research").toggleAttribute("aria-current", view === "research"); if (view === "research") $("nav-research").setAttribute("aria-current", "page");
    $("nav-about").toggleAttribute("aria-current", view === "about"); if (view === "about") $("nav-about").setAttribute("aria-current", "page");
    if (view === "profile") renderProfile(h.slice(7));
    if (view !== "list") window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  renderList();
  renderResearch();
  route();
}

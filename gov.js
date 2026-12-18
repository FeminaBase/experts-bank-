/* صفحة «الحوكمة وتقييم الأثر»: تعرض مصفوفة المعلومات الموثقة (governance.js) فوق مكتبة المنصة */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LIB = new Map((window.LIBRARY || []).map(w => [w.id, w]));
  const D = window.EXPERTS || [], META = window.EXPERTS_META || {};
  // نحتفظ فقط بالسطور التي تشير إلى نتيجة موجودة فعلًا في المكتبة
  const M = (window.GOV_MATRIX || []).map(r => { const w = LIB.get(r.src); const f = w && (w.findings || [])[r.f - 1]; return f ? { ...r, w, finding: f } : null; }).filter(Boolean);
  if (!$("view-gov")) return;
  const fill = (el, vals) => { el.innerHTML = '<option value="">الكل</option>' + vals.map(v => `<option>${esc(v)}</option>`).join(""); el.addEventListener("change", render); };
  fill($("g-country"), [...new Set(M.map(r => r.country))]);
  fill($("g-sector"), [...new Set(M.map(r => r.sector))]);
  $("g-q").addEventListener("input", render);
  const tag = t => `<span class="ctype">${esc(t)}</span>`;
  const list = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;
  const expertsFor = r => D.map(e => ({ e, n: (e.fields || []).filter(f => r.fields.includes(f)).length })).filter(x => x.n).sort((a, b) => b.n - a.n).slice(0, 3);
  function render() {
    const c = $("g-country").value, s = $("g-sector").value, q = $("g-q").value.trim();
    const rows = M.filter(r => (!c || r.country === c) && (!s || r.sector === s) && (!q || JSON.stringify(r).includes(q)));
    $("g-count").textContent = `${rows.length} من ${M.length} سطرًا`;
    $("g-list").innerHTML = rows.map(r => {
      const ex = expertsFor(r);
      return `<article class="gov" id="gov-${esc(r.id)}">
        <div class="k">${esc(r.country)} · ${esc(r.sector)}${r.review ? ` · <span class="rv">حالة المراجعة: ${esc(r.review)}</span>` : ""}</div>
        <ol class="chain">
          <li><b>1. ماذا يقول التقرير؟</b> ${tag("نتيجة من المصدر")}<p>${esc(r.finding.text)} <span class="ref">${esc(r.finding.ref)}</span></p>
            <p class="note">المصدر: <a href="${esc(r.w.link)}" target="_blank" rel="noopener"><bdi>${esc(r.w.title)}</bdi> ↗</a> — ${esc(r.w.org)}${r.w.year ? "، " + esc(r.w.year) : ""}. مستخرجة آليًا، بانتظار مراجعة بشرية.</p></li>
          <li><b>2. ما المشكلة التي يكشفها؟</b> ${tag("استنتاج تحليلي")}<p>${esc(r.gap)}</p></li>
          <li><b>3. كيف قد يُستعمل الذكاء الاصطناعي هنا؟</b> ${tag("مثال افتراضي")}<p>${esc(r.ai)}</p></li>
          <li><b>4. ما الضرر الذي قد يحدث؟</b> ${tag("خطر محتمل")}<p>${esc(r.risk)}</p>${r.how ? `<p><b>كيف ينشأ الخطر:</b> ${esc(r.how)}</p><p class="note"><b>نفترض أن:</b> ${esc(r.assume)}<br><b>ما لا يمكن استنتاجه:</b> ${esc(r.limits)}</p>` : ""}</li>
          <li><b>5. من يتضرر، وأي حقوق؟</b><p>${esc(r.groups.join("، "))}<br>${esc(r.rights.join("، "))}</p></li>
          <li><b>6. ماذا نسأل؟</b>${list(r.questions)}</li>
          <li><b>7. كيف نحمي النساء؟</b> ${tag("توصية للنقاش")}${list(r.safeguards)}</li>
          <li><b>8. من المسؤول؟</b><p>${esc(r.who.join("، "))}</p></li>
          <li><b>9. من يستطيع المساعدة؟</b><p>${esc(r.expertise.join("، "))}</p>${ex.length ? `<p class="note">من الخبيرات في المنصة${META.sample ? " (أمثلة تجريبية)" : ""}: ${ex.map(x => `<a href="#expert-${esc(x.e.id)}">${esc(x.e.name)}</a>`).join("، ")}</p>` : ""}</li>
        </ol>
      </article>`;
    }).join("") || '<div class="empty">لا توجد سطور مطابقة.</div>';
  }
  render();
})();

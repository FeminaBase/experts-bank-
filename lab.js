/* مختبر الحوكمة وتقييم الأثر — نسخة مبسطة (منهجية المنصة 0.1، 12 ديسمبر 2026)
   يعمل كاملًا في المتصفح دون ذكاء اصطناعي ودون إرسال أي بيانات. لا يحسب درجات ولا يصدر حكمًا بأن النظام آمن أو متوافق.
   الأسئلة مستوحاة من: أداة اليونسكو لتقييم الأثر الأخلاقي (EIA)، وإطار NIST لإدارة مخاطر الذكاء الاصطناعي (AI RMF 1.0)،
   وأداة كندا لتقييم الأثر الخوارزمي (AIA)، وتقرير المفوضية السامية لحقوق الإنسان A/HRC/48/31. وليست أداة رسمية لأي منها. */
(function () {
  const $ = id => document.getElementById(id);
  if (!$("gp-sf")) return;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LIB = new Map((window.LIBRARY || []).map(w => [w.id, w]));
  const M = (window.GOV_MATRIX || []).map(r => { const w = LIB.get(r.src); const f = w && (w.findings || [])[r.f - 1]; return f ? { ...r, w, finding: f } : null; }).filter(Boolean);
  const D = window.EXPERTS || [], META = window.EXPERTS_META || {};
  const AXES = [
    { t: "تعريف النظام والغرض", from: "مستوحى من «أسئلة تحديد النطاق» في أداة اليونسكو (EIA)", q: [
      ["need", "هل استخدام الذكاء الاصطناعي ضروري لحل المشكلة، مقارنة بقواعد بسيطة معلنة؟", "توثيق سبب الحاجة إلى الذكاء الاصطناعي، ودراسة بديل أقل خطرًا."],
      ["rights", "هل يمكن للنظام أن يؤثر في حقوق الناس أو في وصولهم إلى خدمة أو مساعدة أو عمل؟", "معاملة النظام كنظام عالي الأثر، وتطبيق كل الضمانات أدناه.", true] ] },
    { t: "البيانات", from: "مستوحى من وظيفتي «الرسم» و«القياس» في إطار NIST AI RMF", q: [
      ["repr", "هل تمثّل البيانات النساء والفئات المتأثرة تمثيلًا كافيًا؟", "مقارنة البيانات بالمعلومات الموثقة المحلية عن الفئات غير الظاهرة، وجمع بيانات تكميلية."],
      ["sex", "هل البيانات مفصلة حسب الجنس بما يسمح بقياس الأثر على النساء؟", "إضافة تفصيل حسب الجنس ونوع الأسرة والإعاقة والنزوح عند الإمكان وبأمان."],
      ["consent", "هل يوجد أساس قانوني أو موافقة واضحة لجمع البيانات واستخدامها؟", "مراجعة الأساس القانوني وقواعد حماية البيانات، وتقليل البيانات إلى الضروري."] ] },
    { t: "مخاطر النوع الاجتماعي والحقوق", from: "إضافة من المنصة، لأن أداة اليونسكو لا تجعل النوع الاجتماعي محورًا مستقلًا", q: [
      ["test", "هل اختُبرت دقة النظام ونتائجه بشكل منفصل للنساء والرجال؟", "اختبار نسب الخطأ والاستبعاد حسب الجنس قبل النشر وبعده."],
      ["gap", "هل يعمل النظام في مجال توجد فيه فجوة موثقة بين النساء والرجال؟", "مراجعة سطور مصفوفة المعلومات الموثقة أدناه ومعالجة كل فجوة قبل النشر.", true] ] },
    { t: "المشاركة المجتمعية", from: "مستوحى من مرحلة «إشراك أصحاب المصلحة» في أداة اليونسكو (EIA)", q: [
      ["consult", "هل استُشيرت نساء من الفئات المتأثرة في تصميم النظام؟", "تنظيم مشاورات آمنة مع نساء من الفئات المتأثرة، بمشاركة خبيرات محليات."],
      ["influence", "هل تستطيع هذه المشاورات تغيير قرارات التصميم فعلًا؟", "تحديد كيف ستؤثر نتائج المشاورات في القرار، وتوثيق ذلك علنًا."] ] },
    { t: "الشفافية والرقابة البشرية والمساءلة", from: "مستوحى من متطلبات الإشعار والمراجعة البشرية في أداة كندا (AIA)، ومن تقرير المفوضية السامية A/HRC/48/31 (الفقرتان 48 و55)", q: [
      ["notice", "هل يُبلَّغ الناس بأن نظامًا آليًا يشارك في القرار المتعلق بهم؟", "إبلاغ المتأثرين بوضوح وبلغتهم بأن نظامًا آليًا يُستخدم."],
      ["human", "هل يراجع إنسان القرارات السلبية (مثل الرفض أو الاستبعاد)؟", "مراجعة بشرية لكل قرار سلبي، مع صلاحية تغييره."],
      ["appeal", "هل توجد آلية اعتراض وشكوى سهلة وآمنة للنساء؟", "قناة اعتراض سرية تديرها موظفات، ومدة رد محددة."],
      ["owner", "هل توجد جهة محددة مسؤولة عن أخطاء النظام وتصحيحها؟", "تسمية جهة مسؤولة، ونشر طريقة الإبلاغ عن الأخطاء."] ] }
  ];
  const ANS = ["نعم", "جزئيًا", "لا", "المعلومات غير كافية"];
  // «لماذا نسأل؟» شرح بسيط لكل سؤال، بلغة غير تقنية
  const WHY = {
    need: "أحيانًا تكفي قاعدة بسيطة وواضحة (مثل: كل أسرة تعيلها امرأة تحصل على المساعدة). النظام الذكي أصعب في الفهم والاعتراض، فيجب أن يكون له سبب مقنع.",
    rights: "إذا كان النظام يقرر من يحصل على مساعدة أو عمل أو علاج، فخطؤه يمسّ حياة الناس مباشرة، ويحتاج حماية أكبر.",
    repr: "النظام يتعلم مما يراه في البيانات. مثال: في اليمن 2% فقط من النساء لديهن حساب مصرفي، فإذا اعتمد النظام على سجلات البنوك، فالنساء لا يظهرن، وقد يظن النظام أنهن غير موجودات.",
    sex: "بدون معرفة عدد النساء والرجال في البيانات والنتائج، لا يمكن أن نعرف إن كان النظام يظلم النساء أصلًا.",
    consent: "بيانات النساء في سياقات النزاع والعنف حساسة. جمعها دون أساس واضح قد يعرّضهن للخطر.",
    test: "النظام قد يكون دقيقًا «في المتوسط» ويخطئ كثيرًا مع النساء. لا نعرف ذلك إلا إذا اختبرناه لكل فئة على حدة.",
    gap: "إذا كانت في المجال فجوة معروفة بين النساء والرجال (في العمل أو الأجر أو الوصول إلى الخدمات)، فالنظام قد يكررها أو يوسّعها. ابحثي عن مجالك في مصفوفة المعلومات الموثقة.",
    consult: "النساء المتأثرات يعرفن عوائق لا تظهر في أي تقرير، مثل من يملك الهاتف في البيت، أو من يستطيع الذهاب إلى مكتب التسجيل.",
    influence: "استشارة شكلية لا تغيّر شيئًا لا تحمي أحدًا. المهم أن يتغير التصميم بناءً على ما قالته النساء.",
    notice: "من لا يعرف أن آلة شاركت في قرار رفضه، لا يستطيع أن يعترض عليه.",
    human: "الآلة تخطئ. وجود إنسان يراجع قرارات الرفض والاستبعاد يمنع أن يُحرم شخص من حقه بسبب خطأ آلي.",
    appeal: "كثير من النساء لا يستطعن الشكوى علنًا أو أمام موظف رجل. القناة يجب أن تكون سهلة وآمنة وسرية.",
    owner: "عندما يخطئ النظام، يجب أن تعرف الناس إلى من يتوجهون، ومن عليه أن يصحح الخطأ."
  };
  const sectors = [...new Set(M.map(r => r.sector))];
  $("lab-sector").innerHTML = sectors.map(s => `<option>${esc(s)}</option>`).join("") + "<option>قطاع آخر</option>";
  const groups = [...new Set(M.flatMap(r => r.groups))];
  $("lab-groups").innerHTML = groups.map((g, i) => `<label class="check"><input type="checkbox" value="${esc(g)}" id="lg${i}"> ${esc(g)}</label>`).join("");
  $("lab-qs").innerHTML = AXES.map((a, ai) => `<fieldset class="axis"><legend>${ai + 1}. ${esc(a.t)}</legend><p class="note">${esc(a.from)}. ليست أداة رسمية.</p>` +
    a.q.map(([k, q]) => `<div class="q"><p>${esc(q)}</p>${WHY[k] ? `<p class="why"><b>لماذا نسأل؟</b> ${esc(WHY[k])}</p>` : ""}<div class="opts">${ANS.map((x, i) => `<label><input type="radio" name="q-${k}" value="${esc(x)}"${i === 3 ? " checked" : ""}> ${esc(x)}</label>`).join("")}</div></div>`).join("") + "</fieldset>").join("");

  $("lab-example").addEventListener("click", () => {
    $("lab-name").value = "نظام افتراضي لتحديد المستفيدين من المساعدات النقدية";
    $("lab-purpose").value = "يرتّب الأسر حسب درجة الاحتياج اعتمادًا على بيانات التسجيل وسجلات الهاتف والتحويلات المالية، ويقترح قائمة المستفيدين على فريق البرنامج.";
    $("lab-country").value = "اليمن"; $("lab-sector").value = "المساعدات الإنسانية والحماية الاجتماعية"; $("lab-decision").value = "يدعم قرارًا بشريًا";
    document.querySelectorAll("#lab-groups input").forEach(c => c.checked = /ربّات|النازحات|الريف|المعيلات/.test(c.value));
    const set = { need: "المعلومات غير كافية", rights: "نعم", repr: "لا", sex: "جزئيًا", consent: "المعلومات غير كافية", test: "لا", gap: "نعم", consult: "لا", influence: "المعلومات غير كافية", notice: "لا", human: "جزئيًا", appeal: "لا", owner: "المعلومات غير كافية" };
    for (const k in set) document.querySelector(`input[name="q-${k}"][value="${set[k]}"]`).checked = true;
    $("lab-run").click();
  });

  $("lab-form").addEventListener("submit", ev => {
    ev.preventDefault();
    const name = $("lab-name").value.trim() || "نظام بلا اسم", purpose = $("lab-purpose").value.trim();
    const country = $("lab-country").value, sector = $("lab-sector").value, decision = $("lab-decision").value;
    const gs = [...document.querySelectorAll("#lab-groups input:checked")].map(c => c.value);
    const ans = {}; AXES.forEach(a => a.q.forEach(([k]) => ans[k] = (document.querySelector(`input[name="q-${k}"]:checked`) || {}).value));
    const rows = M.filter(r => r.sector === sector && (r.country === country || r.country === "عالمي"));
    const rowsOther = rows.length ? [] : M.filter(r => r.country === country);
    const used = rows.length ? rows : rowsOther;
    const needs = [], unknown = [], flags = [];
    AXES.forEach(a => a.q.forEach(([k, q, fix, riskIfYes]) => {
      const v = ans[k];
      if (riskIfYes ? v === "نعم" : v === "لا" || v === "جزئيًا") needs.push({ a: a.t, q, v, fix });
      if (v === "المعلومات غير كافية") unknown.push({ a: a.t, q });
      if (riskIfYes && v === "نعم") flags.push({ rights: "قد يؤثر النظام في حقوق الناس أو في وصولهم إلى الخدمات", gap: "يعمل النظام في مجال توجد فيه فجوة موثقة بين النساء والرجال" }[k]);
    }));
    const lib = (window.LIBRARY || []).filter(w => (w.scope || "").includes(country) && (w.layers || []).some(n => n >= 2)).slice(0, 6);
    const expertise = [...new Set(used.flatMap(r => r.expertise))];
    const fields = new Set(used.flatMap(r => r.fields));
    const ex = D.map(e => ({ e, n: (e.fields || []).filter(f => fields.has(f)).length })).filter(x => x.n).sort((a, b) => b.n - a.n).slice(0, 4);
    const ul = a => a.length ? `<ul>${a.join("")}</ul>` : "<p>لا شيء.</p>";
    $("lab-report").hidden = false;
    $("lab-report").innerHTML = `
      <div class="rep-h"><h3>مسودة تقرير تقييم أولي: ${esc(name)}</h3>
        <p class="warn">هذه مسودة مساعدة للنقاش، وليست تدقيقًا تقنيًا مستقلًا ولا شهادة امتثال، ولا تحكم بأن النظام آمن أو أخلاقي أو قانوني. لا تحسب درجات. وظيفتها دعم التقييم البشري.</p>
        <p class="note">التاريخ: ${new Date().toLocaleDateString("ar")} · منهجية المنصة 0.1 · الأسئلة مستوحاة من UNESCO EIA وNIST AI RMF وCanada AIA وتقرير المفوضية A/HRC/48/31، وليست أداة رسمية لأي منها.</p>
        <div class="rep-btns"><button type="button" id="lab-dl">تنزيل التقرير</button> <button type="button" class="ghost" id="lab-print">طباعة أو حفظ PDF</button></div>
        <p class="note" id="lab-dl-msg" role="status"></p></div>
      <h4>1. وصف النظام وسياق الاستخدام</h4>
      <p>${esc(purpose || "لم يُكتب وصف.")}</p>
      <p>البلد: ${esc(country)} · القطاع: ${esc(sector)} · دور النظام في القرار: ${esc(decision)}</p>
      <p>الفئات المتأثرة كما حددتها المستخدمة: ${esc(gs.join("، ") || "لم تُحدد")}</p>
      ${flags.length ? `<p class="warn">تنبيه حسب إجاباتك: ${esc(flags.join("، و"))}. لذلك يحتاج النظام أعلى مستوى من الضمانات.</p>` : ""}
      <h4>2. المعلومات الموثقة التي تمت مراجعتها</h4>
      ${used.length ? (rows.length ? "" : `<p class="note">لا توجد في المصفوفة سطور لهذا القطاع في ${esc(country)}، فعرضت سطور البلد نفسه للسياق.</p>`) + `<ul>${used.map(r => `<li><span class="ctype">نتيجة من المصدر</span> ${esc(r.finding.text)} <span class="ref">${esc(r.finding.ref)}</span> — <bdi>${esc(r.w.title)}</bdi>، ${esc(r.w.org)}. <button type="button" class="linkbtn" data-goto="gov-${esc(r.id)}">البطاقة في المصفوفة</button></li>`).join("")}</ul>` : "<p>لا توجد بعد معلومات موثقة في المصفوفة لهذا البلد والقطاع. هذه فجوة معرفية يجب سدّها قبل أي تقييم.</p>"}
      ${lib.length ? `<p class="note">تقارير ذات صلة في المكتبة عن ${esc(country)} (طبقات 2 و3 و4): ${lib.map(w => `<bdi>${esc(w.title)}</bdi>`).join("؛ ")}.</p>` : ""}
      <h4>3. المخاطر والآثار المحتملة</h4>
      ${ul(used.map(r => `<li><span class="ctype">خطر محتمل</span> ${esc(r.risk)}<br><span class="note">الفئات: ${esc(r.groups.join("، "))} · الحقوق: ${esc(r.rights.join("، "))}</span></li>`))}
      <h4>4. فجوات المعرفة: أسئلة أجبتِ عنها بـ«المعلومات غير كافية»</h4>
      <p class="note">نقص المعلومات لا يعني أن النظام آمن. كل سؤال هنا يحتاج جوابًا قبل النشر.</p>
      ${ul(unknown.map(x => `<li>${esc(x.q)} <span class="note">(${esc(x.a)})</span></li>`))}
      <h4>5. أسئلة إضافية من المعلومات الموثقة</h4>
      ${ul([...new Set(used.flatMap(r => r.questions))].map(q => `<li>${esc(q)}</li>`))}
      <h4>6. الضمانات والإجراءات المقترحة</h4>
      ${ul([...needs.map(n => `<li>${esc(n.fix)} <span class="note">(لأن الجواب «${esc(n.v)}» على: ${esc(n.q)})</span></li>`), ...[...new Set(used.flatMap(r => r.safeguards))].map(s => `<li>${esc(s)} <span class="note">(من مصفوفة المعلومات الموثقة)</span></li>`)])}
      <h4>7. الجهات المسؤولة</h4>
      <p>${esc([...new Set(used.flatMap(r => r.who))].join("، ") || "يجب تحديدها.")}</p>
      <h4>8. الخبرات المطلوبة</h4>
      <p>${esc(expertise.join("، ") || "خبرة في النوع الاجتماعي وحوكمة البيانات وفي القطاع المعني.")}</p>
      ${ex.length ? `<p class="note">خبيرات في المنصة قد يساهمن${META.sample ? " (أمثلة تجريبية)" : ""}: ${ex.map(x => `<a href="#expert-${esc(x.e.id)}">${esc(x.e.name)}</a>`).join("، ")}. التواصل عبر فريق المنصة.</p>` : ""}
      <h4>9. حدود هذا التقييم</h4>
      <ul><li>يعتمد على إجابات المستخدمة وعلى ${M.length} سطرًا فقط في مصفوفة أولية لم يراجعها الفريق بعد.</li><li>نتائج المكتبة مستخرجة آليًا وأرقام صفحاتها تقريبية.</li><li>لم يُختبر النظام نفسه، ولم تُستشر الفئات المتأثرة ضمن هذه الأداة.</li><li>أداة اليونسكو الكاملة تتطلب فريقًا متنوعًا وورشة تعاونية ومشاركة أصحاب المصلحة. هذه المسودة نقطة بداية لذلك، لا بديل عنه.</li></ul>`;
    $("lab-report").scrollIntoView({ behavior: "smooth" });
    $("lab-dl").onclick = () => saveReport($("lab-report"), $("lab-dl-msg"), "تقرير تقييم أولي - " + name, "taqrir-taqyim");
    $("lab-print").onclick = () => { try { window.print(); } catch (e) {} setTimeout(() => { $("lab-dl-msg").textContent = "إن لم تظهر نافذة الطباعة، فاستعملي «تنزيل التقرير»، ثم افتحي الملف واطبعيه أو احفظيه PDF من المتصفح."; }, 800); };
  });
  // تنزيل التقرير كملف HTML مستقل يُفتح في أي متصفح ويُطبع أو يُحفظ PDF
  async function saveReport(src, msg, title, base) {
    msg.textContent = "";
    const body = src.cloneNode(true);
    body.querySelectorAll("button, [role=status]").forEach(b => b.remove());
    body.querySelectorAll('a[href^="#"]').forEach(a => a.replaceWith(document.createTextNode(a.textContent)));
    const css = "body{font:16px/1.7 'Thmanyah Sans','IBM Plex Sans Arabic',Tahoma,Arial,sans-serif;color:#111;max-width:860px;margin:32px auto;padding:0 20px}h3{color:#0b1f4b;font-size:24px}h4{color:#0b1f4b;margin-top:28px;border-bottom:1px solid #ddd;padding-bottom:4px}.warn{background:#fff3f6;border-inline-start:4px solid #5b2a86;padding:8px 12px}.note,.ref{color:#555;font-size:14px}.ctype{display:inline-block;font-size:12px;border:1px solid #0b1f4b;border-radius:10px;padding:0 8px;margin-inline-end:6px}@media print{body{margin:0}}";
    const html = '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(title) + '</title><style>' + css + '</style></head><body>' + body.innerHTML + '<p class="note">صدر من منصة ' + esc((window.SITE_CONFIG || {}).siteName || "") + '.</p></body></html>';
    const filename = base + "-" + new Date().toISOString().slice(0, 10) + ".html";
    try {
      const dl = window.claude && window.claude.use ? await Promise.race([window.claude.use("downloads"), new Promise(r => setTimeout(() => r(null), 3000))]) : null;
      if (dl) { await dl.save({ filename, data: new Blob([html], { type: "text/html" }) }); msg.textContent = "تم حفظ التقرير. افتحيه في المتصفح لتطبعيه أو تحفظيه PDF."; return; }
      if (window.claude && window.claude.use) { msg.textContent = "التنزيل غير متاح في هذا العرض. افتحي المنصة من رابطها على GitHub Pages، أو اطلبي من صاحبة المنصة فتح الرابط لك."; return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" })); a.download = filename;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      msg.textContent = "تم تنزيل التقرير. افتحيه في المتصفح لتطبعيه أو تحفظيه PDF.";
    } catch (e) { msg.textContent = "لم يكتمل التنزيل (ربما أُلغي). جرّبي مرة أخرى."; }
  }
  // أزرار الانتقال داخل الصفحة (بدل روابط # التي تغيّر الصفحة)
  // الخيارات الثلاثة: ملف المخاطر، المصفوفة، خريطة الفجوات
  const gtab = pid => {
    document.querySelectorAll("#view-gov .gpanel").forEach(p => { p.hidden = p.id !== pid; });
    document.querySelectorAll("#view-gov .gtabs [role=tab]").forEach(t => t.setAttribute("aria-selected", String(t.getAttribute("aria-controls") === pid)));
  };
  document.querySelectorAll("#view-gov .gtabs [role=tab]").forEach(t => t.addEventListener("click", () => gtab(t.getAttribute("aria-controls"))));
  $("view-gov").addEventListener("click", ev => {
    const b = ev.target.closest("[data-goto]"); if (!b) return;
    const pan = $(b.dataset.goto) && $(b.dataset.goto).closest(".gpanel"); if (pan) gtab(pan.id);
    let el = $(b.dataset.goto);
    if (el && el.offsetParent === null && $("g-q")) { $("g-q").value = ""; ["g-country", "g-sector"].forEach(id => { if ($(id)) $(id).selectedIndex = 0; }); $("g-q").dispatchEvent(new Event("input")); el = $(b.dataset.goto); }
    if (el) { el.scrollIntoView({ behavior: "smooth", block: "start" }); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1600); }
  });

  // ===== ملف مخاطر قطاع: بلد + قطاع فقط، دون وصف نظام =====
  const COUNTRIES = ["اليمن", "الأردن"];
  const SECTORS = [...new Set(M.map(r => r.sector))];
  // قطاعات مهمة لا توجد لها أدلة بعد في المصفوفة (تظهر في خريطة الفجوات بصدق)
  const MORE = ["الصحة", "التعليم", "العدالة والشرطة والأمن", "الإعلام والمعلومات", "الهوية الرقمية والخدمات الحكومية"];
  if ($("sf-sector")) {
    $("sf-sector").innerHTML = SECTORS.map(x => `<option>${esc(x)}</option>`).join("");
    $("sf-run").addEventListener("click", () => sectorFile($("sf-country").value, $("sf-sector").value));
  }
  const uniq = a => [...new Set(a)];
  function sectorFile(country, sector) {
    const own = M.filter(r => r.sector === sector && r.country === country);
    const global = M.filter(r => r.sector === sector && r.country === "عالمي");
    const other = M.filter(r => r.sector === sector && r.country !== country && r.country !== "عالمي");
    const rows = own.length ? own.concat(global) : global.length ? global : other;
    const borrowed = !own.length && rows.length;
    const fields = new Set(rows.flatMap(r => r.fields));
    const reading = (window.LIBRARY || []).filter(w => (w.scope || "").includes(country) && !rows.some(r => r.w.id === w.id) && (w.fields || []).some(f => fields.has(f))).slice(0, 5);
    const ex = D.map(e => ({ e, n: (e.fields || []).filter(f => fields.has(f)).length })).filter(x => x.n).sort((a, b) => b.n - a.n).slice(0, 4);
    const li = a => a.length ? `<ul>${a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "<p>لا شيء بعد.</p>";
    const el = $("sf-report"); el.hidden = false;
    el.innerHTML = `
      <div class="rep-h"><h3>ملف الفحص الأولي لمخاطر قطاع: ${esc(sector)} في ${esc(country)}</h3>
        <p class="warn">ملف للنقاش والمناصرة، مبني على تقارير مكتبة المنصة. لا يقيّم أي نظام محدد، ولا يثبت أن نظامًا ما يميّز ضد النساء. يحدد أين يجب أن نسأل.</p>
        <p class="note">التاريخ: ${new Date().toLocaleDateString("ar")} · منهجية المنصة 0.1 · بانتظار مراجعة الفريق.</p>
        <div class="rep-btns"><button type="button" id="sf-dl">تنزيل الملف</button> <button type="button" class="ghost" id="sf-ask">اسألي ${esc((window.SITE_CONFIG || {}).assistantName || "دليلة")} عن هذا القطاع</button></div>
        <p class="note" id="sf-msg" role="status"></p></div>
      ${!rows.length ? `<p class="warn">لا توجد بعد في المنصة معلومات موثقة عن هذا القطاع. هذه فجوة معرفية.</p>` : ""}
      ${borrowed ? `<p class="note">لا توجد بعد معلومات موثقة عن هذا القطاع في ${esc(country)} تحديدًا، فعرضتُ معلومات موثقة ${global.length ? "عالمية" : "من بلد آخر"} للسياق فقط. لا تُنقل نتائجها إلى ${esc(country)} دون تحقق.</p>` : ""}
      <h4>1. ما تقوله تقاريرنا</h4>
      ${rows.length ? `<ul>${rows.map(r => `<li><span class="ctype">نتيجة من المصدر</span> ${esc(r.finding.text)} <span class="ref">${esc(r.finding.ref)}</span> — <bdi>${esc(r.w.title)}</bdi>، ${esc(r.w.org)}${r.country !== country ? ` <span class="note">(${esc(r.country)})</span>` : ""}.<br><span class="note">الفجوة: ${esc(r.gap)}</span> <button type="button" class="linkbtn" data-goto="gov-${esc(r.id)}">البطاقة كاملة</button></li>`).join("")}</ul>` : "<p>لا شيء بعد.</p>"}
      ${reading.length ? `<p class="note">تقارير أخرى عن ${esc(country)} في المكتبة قد تفيد:</p><ul class="note">${reading.map(w => `<li><bdi>${esc(w.title)}</bdi> — ${esc(w.org)}</li>`).join("")}</ul>` : ""}
      <h4>2. كيف قد يُستعمل الذكاء الاصطناعي في هذا القطاع</h4>${li(uniq(rows.map(r => r.ai)))}
      <h4>3. أين قد يقع الضرر</h4>
      ${rows.length ? `<ul>${rows.map(r => `<li><span class="ctype">خطر محتمل</span> ${esc(r.risk)}${r.how ? `<br><span class="note">كيف ينشأ: ${esc(r.how)} · ما لا يمكن استنتاجه: ${esc(r.limits)}</span>` : ""}<br><span class="note">الأكثر تأثرًا: ${esc(r.groups.join("، "))} · الحقوق: ${esc(r.rights.join("، "))}</span></li>`).join("")}</ul>` : "<p>لا شيء بعد.</p>"}
      <h4>4. أسئلة يجب طرحها على أي جهة تستعمل الذكاء الاصطناعي في هذا القطاع</h4>${li(uniq(rows.flatMap(r => r.questions)))}
      <h4>5. ضمانات نطالب بها</h4>${li(uniq(rows.flatMap(r => r.safeguards)))}
      <h4>6. من المسؤول</h4>${li(uniq(rows.flatMap(r => r.who)))}
      <h4>7. الخبرات المطلوبة</h4>${li(uniq(rows.flatMap(r => r.expertise)))}
      ${ex.length ? `<p>خبيرات في المنصة قد يساعدن${META.sample ? " (أمثلة تجريبية حاليًا)" : ""}: ${ex.map(x => `<a href="#expert-${esc(x.e.id)}">${esc(x.e.name)}</a>`).join("، ")}. التواصل عبر فريق المنصة.</p>` : ""}
      <h4>8. حدود هذا الملف</h4>
      <p class="note">هذا فحص أولي، وليس تقييم أثر شاملًا، لأنه لا يصف نظامًا محددًا. النتائج مستخرجة آليًا من التقارير وتنتظر مراجعة بشرية. الربط بين فجوة اجتماعية وخطر في الذكاء الاصطناعي استنتاج تحليلي، لا نتيجة مثبتة. راجعي المصادر الأصلية قبل الاقتباس.</p>`;
    $("sf-dl").onclick = () => saveReport(el, $("sf-msg"), "ملف مخاطر قطاع - " + sector + " - " + country, "malaf-qitaa");
    $("sf-ask").onclick = () => {
      const q = $("smart-q"); if (!q) return;
      q.value = "ماذا تقول البحوث عن أوضاع النساء في قطاع " + sector + " في " + country + "، وما المخاطر المحتملة لاستعمال الذكاء الاصطناعي فيه؟";
      q.dispatchEvent(new Event("input")); $("chat").hidden = false; if ($("launcher")) $("launcher").hidden = true; q.focus();
    };
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ===== خريطة الفجوات =====
  if ($("gap-map")) {
    const all = SECTORS.concat(MORE.filter(x => !SECTORS.includes(x)));
    const n = (c, sec) => M.filter(r => r.country === c && r.sector === sec).length;
    const g = sec => M.filter(r => r.country === "عالمي" && r.sector === sec).length;
    $("gap-map").innerHTML = `<table class="gap"><thead><tr><th>القطاع</th>${COUNTRIES.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${all.map(sec => `<tr><th>${esc(sec)}${g(sec) ? ` <span class="note">(+ معلومات موثقة عالمية)</span>` : ""}</th>${COUNTRIES.map(c => { const k = n(c, sec); return k ? `<td class="has"><button type="button" data-sf="${esc(c)}|${esc(sec)}">${k} ${k === 1 ? "معلومة موثقة" : "معلومات موثقة"}</button></td>` : `<td class="none">لا معلومات موثقة بعد</td>`; }).join("")}</tr>`).join("")}</tbody></table>`;
    const total = all.length * COUNTRIES.length, empty = all.reduce((t, sec) => t + COUNTRIES.filter(c => !n(c, sec)).length, 0);
    $("gap-sum").textContent = `${empty} خانة من ${total} بلا معلومات موثقة بعد. الخانة الفارغة تعني غياب المصادر في مكتبتنا، لا غياب الأبحاث في البلد.`;
    $("gap-map").addEventListener("click", ev => {
      const b = ev.target.closest("[data-sf]"); if (!b) return;
      const [c, sec] = b.dataset.sf.split("|");
      gtab("gp-sf"); $("sf-country").value = c; $("sf-sector").value = sec; sectorFile(c, sec);
    });
  }
})();

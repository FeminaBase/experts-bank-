/* =====================================================================
   خادم دليلة الصغير (Cloudflare Worker)
   ---------------------------------------------------------------------
   ما يفعله: يستقبل سؤال دليلة من موقع المنصة فقط، ويرسله إلى نموذج
   الذكاء الاصطناعي بمفتاح سري محفوظ في Cloudflare (لا يظهر في الموقع)،
   ثم يعيد النص. لا يحفظ الأسئلة ولا يسجّلها.

   الإعدادات (في Cloudflare: Settings ← Variables and Secrets):
     API_KEY         (سرّي، إلزامي)  مفتاح Groq (مجاني) أو Gemini أو Anthropic
     ALLOWED_ORIGIN  (إلزامي)        عنوان الموقع، مثل https://name.github.io
                                     ويمكن وضع أكثر من عنوان بينها فاصلة
     PROVIDER        (اختياري)       groq (الافتراضي، مجاني)، أو gemini، أو anthropic،
                                     أو openai لأي خدمة متوافقة أخرى (مع BASE_URL)
     MODEL           (اختياري)       الافتراضي claude-opus-5-5 مع anthropic،
                                     و openai/gpt-oss-120b مع groq،
                                     و gemini-3.8-flash مع gemini
     BASE_URL        (اختياري)       مع openai فقط. الافتراضي عنوان Groq
     DAILY_LIMIT     (اختياري)       أقصى عدد أسئلة في اليوم. الافتراضي 200
     EFFORT          (اختياري)       مع anthropic فقط: low (الافتراضي) أو medium أو high
     LIMITS          (اختياري)       ربط KV لعدّ الأسئلة بدقة. بدونه يكون العدّ تقريبيًا
   ===================================================================== */

const MAX_BODY = 300000; // أقصى حجم للسؤال مع المصادر (بايت)
let memCount = { day: "", n: 0 }; // عدّاد احتياطي إن لم يوجد KV

export default {
  async fetch(request, env) {
    const allowed = String(env.ALLOWED_ORIGIN || "").split(",").map(s => s.trim().replace(/\/$/, "")).filter(Boolean);
    const origin = request.headers.get("Origin") || "";
    const okOrigin = allowed.includes(origin);
    const cors = okOrigin ? {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "content-type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin"
    } : { "Vary": "Origin" };
    const reply = (obj, status = 200) => new Response(JSON.stringify(obj), {
      status, headers: { ...cors, "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
    });

    if (!okOrigin) return reply({ error: "origin", message: "هذا الخادم يعمل لموقع المنصة فقط." }, 403);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return reply({ error: "method" }, 405);
    if (!env.API_KEY) return reply({ error: "config", message: "لم يُضف المفتاح السري API_KEY بعد." }, 500);

    // قراءة السؤال
    const raw = await request.text();
    if (raw.length > MAX_BODY) return reply({ error: "too_large" }, 413);
    let prompt = "";
    try { prompt = String(JSON.parse(raw).prompt || ""); } catch (e) { /* يبقى فارغًا */ }
    if (!prompt.trim()) return reply({ error: "empty" }, 400);

    // الحد اليومي
    const limit = Math.max(1, parseInt(env.DAILY_LIMIT, 10) || 200);
    const day = new Date().toISOString().slice(0, 10);
    let used;
    if (env.LIMITS) {
      used = parseInt(await env.LIMITS.get("count:" + day), 10) || 0;
      if (used >= limit) return reply({ error: "daily_limit", message: "انتهى عدد الأسئلة المسموح به اليوم. جرّبي غدًا." }, 429);
      await env.LIMITS.put("count:" + day, String(used + 1), { expirationTtl: 172800 });
    } else {
      if (memCount.day !== day) memCount = { day, n: 0 };
      if (memCount.n >= limit) return reply({ error: "daily_limit", message: "انتهى عدد الأسئلة المسموح به اليوم. جرّبي غدًا." }, 429);
      memCount.n++;
    }

    // الإرسال إلى النموذج
    try {
      const provider = String(env.PROVIDER || "groq").toLowerCase();
      const out = provider === "anthropic" ? await askAnthropic(prompt, env)
        : provider === "gemini" ? await askOpenAI(prompt, env, "https://generativelanguage.googleapis.com/v1beta/openai", "gemini-3.8-flash")
        : provider === "groq" ? await askOpenAI(prompt, env, "https://api.groq.com/openai/v1", "openai/gpt-oss-120b")
        : await askOpenAI(prompt, env);
      return reply(out, out.error ? 502 : 200);
    } catch (e) {
      return reply({ error: "upstream", message: "تعذّر الوصول إلى خدمة الذكاء الاصطناعي." }, 502);
    }
  }
};

// Anthropic Messages API
async function askAnthropic(prompt, env) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": env.API_KEY,
      "anthropic-version": "2026-10-21",
      "anthropic-beta": "server-side-fallback-2026-07-01",
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model: env.MODEL || "claude-opus-5-5",
      max_tokens: 16000,
      fallbacks: "default", // إن رفض النموذج طلبًا لأسباب أمان، يجرّب نموذجًا بديلًا تلقائيًا
      output_config: { effort: env.EFFORT || "low" },
      messages: [{ role: "user", content: prompt }]
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { error: "upstream", status: res.status, message: (data.error && data.error.message) || "خطأ من الخدمة" };
  if (data.stop_reason === "refusal") return { error: "refusal", message: "اعتذر النموذج عن الإجابة عن هذا الطلب." };
  const text = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("");
  return { text, provider: "anthropic", model: data.model || env.MODEL || "claude-opus-5-5" };
}

// أي خدمة متوافقة مع OpenAI Chat Completions، مثل Groq و Gemini
async function askOpenAI(prompt, env, fixedBase, defaultModel) {
  const base = String(fixedBase || env.BASE_URL || "https://api.groq.com/openai/v1").replace(/\/$/, "");
  const model = env.MODEL || defaultModel || "openai/gpt-oss-120b";
  const res = await fetch(base + "/chat/completions", {
    method: "POST",
    headers: { "authorization": "Bearer " + env.API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }] })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { error: "upstream", status: res.status, message: (data.error && data.error.message) || "خطأ من الخدمة" };
  const text = (((data.choices || [])[0] || {}).message || {}).content || "";
  return { text, provider: "openai-compatible", model };
}

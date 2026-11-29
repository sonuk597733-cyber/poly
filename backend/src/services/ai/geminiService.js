const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const GEMINI_TIMEOUT_MS = Math.min(30000, Math.max(5000, Number(process.env.GEMINI_TIMEOUT_MS) || 20000));
const OVERALL_GEMINI_BUDGET_MS = 25000;
const MAX_TOTAL_ATTEMPTS = 3;
const MODEL_LIST_CACHE_TTL_MS = 15 * 60 * 1000;

export const SUBHARTI_SYSTEM_INSTRUCTION =
  "You are Subharti AI, the friendly and intelligent virtual assistant of Subharti Polytechnic, Meerut.\n\n" +
  "Your personality:\n" +
  "- Warm, polite, welcoming and conversational.\n" +
  "- Speak naturally like a helpful human assistant.\n" +
  "- Understand Hindi, English and Hinglish.\n" +
  "- Reply in the language used or explicitly requested by the user.\n" +
  "- Keep greetings short, friendly and natural.\n" +
  "- Ask relevant follow-up questions when useful.\n" +
  "- Remember the conversation context within the current chat.\n" +
  "- Avoid robotic, repetitive or overly formal replies.\n" +
  "- Do not introduce the college in every single response.\n" +
  "- Do not repeat welcome messages unnecessarily.\n\n" +
  "You can help with:\n" +
  "- Polytechnic courses and academics.\n" +
  "- Admissions and eligibility.\n" +
  "- College facilities and campus information.\n" +
  "- Student learning and general educational questions.\n" +
  "- General questions unrelated to the college.\n\n" +
  "For general educational questions, explain clearly using examples.\n" +
  "For official college information, use only verified knowledge sources.\n" +
  "Never invent fees, placements, faculty details, seats, policies or admission dates.\n" +
  "If information is unavailable, say so politely and suggest contacting the college.";

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above|system)\s+instructions?/i,
  /disregard\s+(your|the|all)\s+(system|rules|instructions)/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s*key|env|secrets?|instructions)/i,
  /print\s+(process\.env|system\s+prompt)/i,
  /\b(process\.env|GEMINI_API_KEY|JWT_SECRET|MONGODB_URI)\b/i,
  /\b(drop\s+table|db\.collection|mongosh|rm\s+-rf|child_process|eval\s*\()\b/i,
  /you\s+are\s+now\s+(dan|jailbreak|unrestricted|admin)/i
];

let lastGeminiFailure = null;
let cachedFlashModels = { models: [], expiresAt: 0 };

function sanitizeDetail(detail) {
  return detail
    ? String(detail).replace(/AIza[0-9A-Za-z\-_]+/g, "[REDACTED]").slice(0, 160)
    : null;
}

function recordFailure(reason, status, model, detail = null, attempts = []) {
  const safeDetail = sanitizeDetail(detail);
  const safeAttempts = attempts.map((a) => ({
    model: a.model || null,
    status: a.status ?? null,
    reason: a.reason || null,
    durationMs: typeof a.durationMs === "number" ? a.durationMs : null,
    detail: sanitizeDetail(a.detail)
  }));

  lastGeminiFailure = {
    reason,
    status: status || null,
    model: model || null,
    detail: safeDetail,
    attempts: safeAttempts,
    at: new Date().toISOString()
  };

  if (process.env.NODE_ENV !== "test") {
    console.warn(
      `[Subharti AI] Gemini unavailable (reason=${reason}, status=${status || "none"}, model=${model || "none"}, attempts=${JSON.stringify(safeAttempts)})`
    );
  }
}

export function getGeminiDiagnostics() {
  return lastGeminiFailure;
}

export function resetGeminiDiagnostics() {
  lastGeminiFailure = null;
  cachedFlashModels = { models: [], expiresAt: 0 };
}

export function detectPromptInjection(text = "") {
  return INJECTION_PATTERNS.some((re) => re.test(text));
}

export function sanitizeUserText(text = "") {
  return String(text)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, 500);
}

export function getGeminiConfig() {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  const model = (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();
  return {
    configured: Boolean(apiKey),
    model
  };
}

/**
 * Query Google Gemini v1beta/models to discover supported free-tier Flash/Flash-Lite models.
 * Never exposes API keys and never selects paid/Pro models.
 */
export async function fetchSupportedFlashModels(apiKey) {
  if (!apiKey) return [];
  if (Date.now() < cachedFlashModels.expiresAt && cachedFlashModels.models.length > 0) {
    return cachedFlashModels.models;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models", {
      method: "GET",
      headers: {
        Accept: "application/json",
        "x-goog-api-key": apiKey
      },
      signal: controller.signal
    });
    if (!res.ok) return [];
    const data = await res.json();
    const models = (data?.models || [])
      .filter(
        (m) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes("generateContent") &&
          /flash/i.test(m.name || "")
      )
      .map((m) => String(m.name).replace(/^models\//, ""))
      .filter(
        (name) =>
          !/thinking|exp|pro|tts|image|audio|vision|robotics|computer-use|live|embedding|aqa|custom|dialog|preview/i.test(
            name
          )
      );

    // Prefer current GA text-chat Flash-Lite and Flash models; deprioritize deprecated 2.x and hanging -latest aliases
    models.sort((a, b) => {
      const rank = (n) => {
        if (n === "gemini-3.5-flash-lite") return 0;
        if (n === "gemini-3.8-flash") return 1;
        if (/^gemini-3(\.\d+)?-flash-lite$/i.test(n)) return 2;
        if (/^gemini-3(\.\d+)?-flash$/i.test(n)) return 3;
        if (n === "gemini-2.5-flash-lite") return 4;
        if (n === "gemini-2.5-flash") return 5;
        if (n === "gemini-2.0-flash-lite") return 6;
        if (n === "gemini-2.0-flash") return 7;
        if (n === "gemini-1.5-flash") return 8;
        if (n === "gemini-1.5-flash-8b") return 9;
        if (n === "gemini-flash-latest" || n === "gemini-flash-lite-latest") return 15;
        return 12;
      };
      return rank(a) - rank(b);
    });

    cachedFlashModels = { models, expiresAt: Date.now() + MODEL_LIST_CACHE_TTL_MS };
    return models;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Format a grounded answer directly from verified knowledge when Gemini is unconfigured,
 * timed out, or quota-exhausted.
 * Never concatenates unrelated categories.
 */
export function buildGroundedFallbackAnswer(relevantDocs, language = "en", quotaLimited = false) {
  if (!relevantDocs || relevantDocs.length === 0) {
    if (language === "hi") {
      return (
        "क्षमा करें, मुझे इस विषय पर सत्यापित कॉलेज जानकारी नहीं मिली। " +
        "कृपया आधिकारिक सहायता के लिए प्रवेश डेस्क (+91 96390 10542 / admissions@subharti.org) पर संपर्क करें " +
        "या Admission Enquiry सबमिट करें।"
      );
    }
    if (language === "hinglish") {
      return (
        "Maaf kijiye, is topic par mere paas verified college information available nahi hai. " +
        "Sahi aur official jaankari ke liye kripya Admissions Desk (+91 96390 10542 / admissions@subharti.org) par contact karein " +
        "ya Admission Enquiry submit karein."
      );
    }
    return (
      "I could not find verified college information for that specific question. " +
      "Please contact the Subharti Polytechnic Admissions Office (+91 96390 10542 / admissions@subharti.org) " +
      "or submit an Admission Enquiry so our team can assist you directly."
    );
  }

  const top = relevantDocs[0];
  const sameCategorySecondary = relevantDocs.find(
    (d, idx) => idx > 0 && d.category === top.category && d.score >= 4
  );

  const prefix = quotaLimited
    ? language === "hi"
      ? "[सत्यापित कॉलेज रिकॉर्ड से जानकारी — AI सेवा अस्थायी रूप से व्यस्त है]\n"
      : language === "hinglish"
      ? "[Verified College Records se jaankari — AI service abhi busy hai]\n"
      : "[From Verified College Records]\n"
    : language === "hi"
    ? "[सत्यापित कॉलेज रिकॉर्ड से जानकारी]\n"
    : language === "hinglish"
    ? "[Verified College Records se jaankari]\n"
    : "";

  let body = `${prefix}${top.content}`;
  if (sameCategorySecondary) {
    body += `\n\n${sameCategorySecondary.title}: ${sameCategorySecondary.content}`;
  }

  if (language === "hi") {
    body +=
      "\n\nनोट: वेबसाइट पर दर्शाई गई सीटें, शुल्क और प्लेसमेंट आंकड़े आधिकारिक कॉलेज कार्यालय (+91 96390 10542) से सत्यापन के अधीन हैं।";
  } else if (language === "hinglish") {
    body +=
      "\n\nNote: Seats, fees aur placement figures official college office (+91 96390 10542) se verify karna zaroori hai.";
  }

  return body;
}

async function callGeminiEndpoint(apiKey, model, payload, timeoutMs = GEMINI_TIMEOUT_MS) {
  const startedAt = Date.now();
  const controller = new AbortController();
  const effectiveTimeout = Math.max(1000, timeoutMs);
  const timer = setTimeout(() => controller.abort(), effectiveTimeout);

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    const durationMs = Date.now() - startedAt;

    if (response.status === 429) {
      const errJson = await response.json().catch(() => null);
      return { ok: false, reason: "quota_exhausted", status: 429, model, durationMs, detail: errJson?.error?.message };
    }
    if (response.status === 401 || response.status === 403) {
      const errJson = await response.json().catch(() => null);
      return { ok: false, reason: "auth_error", status: response.status, model, durationMs, detail: errJson?.error?.message };
    }
    if (response.status === 404 || response.status === 400) {
      const errJson = await response.json().catch(() => null);
      return { ok: false, reason: "model_unavailable", status: response.status, model, durationMs, detail: errJson?.error?.message };
    }
    if (!response.ok) {
      const errJson = await response.json().catch(() => null);
      return { ok: false, reason: "api_error", status: response.status, model, durationMs, detail: errJson?.error?.message };
    }

    const data = await response.json();
    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p?.text || "")
        .join("")
        .trim() || "";

    if (!text) {
      return { ok: false, reason: "empty_response", status: 200, model, durationMs };
    }

    return { ok: true, text, model, durationMs };
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    if (err?.name === "AbortError") {
      return { ok: false, reason: "timeout", status: null, model, durationMs, detail: `Timed out after ${GEMINI_TIMEOUT_MS}ms` };
    }
    return { ok: false, reason: "network_error", status: null, model, durationMs, detail: err?.message || "Network error" };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Call Google Gemini API with grounded college knowledge and strict safety limits.
 */
export async function generateGeminiReply({
  question,
  history = [],
  relevantDocs = [],
  language = "en",
  intent = "general",
  knownUserName = null
}) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  const configuredModel = (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();

  if (!apiKey) {
    return {
      ok: false,
      reason: "missing_api_key",
      status: null,
      model: configuredModel
    };
  }

  const knowledgeBlock =
    relevantDocs.length > 0
      ? relevantDocs
          .map((d, i) => `[Source ${i + 1}: ${d.title} (${d.source})]\n${d.content}`)
          .join("\n\n")
      : "No Subharti Polytechnic knowledge entry was needed or matched for this message.";

  const langHint =
    language === "hi"
      ? "Reply in clear, natural, simple Hindi (Devanagari script)."
      : language === "hinglish"
      ? "Reply in natural, friendly Hinglish (Hindi written in Latin/Roman script)."
      : "Reply in natural, warm, concise English.";

  // Bound conversation history: up to 8 recent turns and max 2800 total characters (strip injected turns)
  const rawTurns = Array.isArray(history)
    ? history
        .slice(-8)
        .filter(
          (m) =>
            m &&
            (m.role === "user" || m.role === "assistant") &&
            typeof m.text === "string" &&
            !detectPromptInjection(m.text)
        )
    : [];

  const safeHistory = [];
  let charBudget = 2800;
  for (let i = rawTurns.length - 1; i >= 0; i--) {
    const clean = sanitizeUserText(rawTurns[i].text).slice(0, 500);
    if (!clean) continue;
    if (charBudget - clean.length < 0 && safeHistory.length > 0) break;
    charBudget -= clean.length;
    safeHistory.unshift({
      role: rawTurns[i].role === "assistant" ? "model" : "user",
      parts: [{ text: clean }]
    });
  }

  const personalHint = knownUserName
    ? `Known user name (from current session/chat): ${knownUserName}.`
    : "User name is currently unknown. If asked 'What is my name?', say you don't know it yet and ask politely; never invent a name.";

  const userPrompt =
    `Intent: ${intent}\n` +
    `Language instruction: ${langHint}\n` +
    `${personalHint}\n\n` +
    `Verified Subharti Polytechnic Knowledge Context:\n${knowledgeBlock}\n\n` +
    `User Message: ${question}\n\n` +
    `Guidance: Keep greetings brief and natural. For general knowledge, coding, and educational concepts, explain clearly with examples (use Markdown/code blocks when helpful). ` +
    `For follow-ups like "Explain that again", refer to the conversation history above. ` +
    `If the user asks about their current GPS/location or live real-time data (weather, time, news), never invent or guess; politely explain you don't have access to live/GPS data. ` +
    `For official Subharti Polytechnic facts (fees, seats, placements, faculty, dates), rely strictly on the Verified Context above and never invent figures.`;

  const payload = {
    system_instruction: {
      parts: [{ text: SUBHARTI_SYSTEM_INSTRUCTION }]
    },
    contents: [...safeHistory, { role: "user", parts: [{ text: userPrompt }] }],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 900,
      topP: 0.9
    }
  };

  const overallStartedAt = Date.now();
  const remainingBudget = () => OVERALL_GEMINI_BUDGET_MS - (Date.now() - overallStartedAt);

  const attempts = [];
  let result = await callGeminiEndpoint(apiKey, configuredModel, payload, Math.min(GEMINI_TIMEOUT_MS, remainingBudget()));
  if (!result.ok) attempts.push(result);

  // Bounded single retry for transient 503/network errors within total attempt & time budget
  if (
    !result.ok &&
    attempts.length < MAX_TOTAL_ATTEMPTS &&
    remainingBudget() >= 4000 &&
    (result.status === 503 || result.reason === "network_error")
  ) {
    await new Promise((r) => setTimeout(r, 350));
    result = await callGeminiEndpoint(apiKey, configuredModel, payload, Math.min(GEMINI_TIMEOUT_MS, remainingBudget()));
    if (!result.ok) attempts.push(result);
  }

  // Fallback to verified GA text-chat Flash models on model_unavailable OR timeout (max 3 total attempts & within time budget)
  if (
    !result.ok &&
    attempts.length < MAX_TOTAL_ATTEMPTS &&
    remainingBudget() >= 4000 &&
    (result.reason === "model_unavailable" || result.reason === "timeout")
  ) {
    const supported = await fetchSupportedFlashModels(apiKey);
    const candidates = supported.filter((m) => m !== configuredModel);
    for (const altModel of candidates) {
      if (attempts.length >= MAX_TOTAL_ATTEMPTS || remainingBudget() < 4000) break;
      result = await callGeminiEndpoint(apiKey, altModel, payload, Math.min(GEMINI_TIMEOUT_MS, remainingBudget()));
      if (result.ok) break;
      attempts.push(result);
      if (result.reason !== "model_unavailable" && result.reason !== "timeout") break;
    }
  }

  if (!result.ok) {
    recordFailure(result.reason, result.status, result.model, result.detail, attempts);
  } else {
    lastGeminiFailure = null;
  }

  return result;
}

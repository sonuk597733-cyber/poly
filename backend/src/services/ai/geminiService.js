const DEFAULT_GEMINI_MODEL = "gemini-2.0-flash";
const GEMINI_TIMEOUT_MS = 12000;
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

function recordFailure(reason, status, model) {
  lastGeminiFailure = {
    reason,
    status: status || null,
    model: model || null,
    at: new Date().toISOString()
  };
  if (process.env.NODE_ENV !== "test") {
    console.warn(
      `[Subharti AI] Gemini unavailable (reason=${reason}, status=${status || "none"}, model=${model || "none"})`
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
      .filter((name) => !/thinking|exp|pro/i.test(name));

    // Prefer stable 2.5-flash / 2.0-flash / flash-lite models first
    models.sort((a, b) => {
      const rank = (n) =>
        n === "gemini-2.5-flash"
          ? 0
          : n === "gemini-2.5-flash-lite"
          ? 1
          : n === "gemini-2.0-flash"
          ? 2
          : n === "gemini-2.0-flash-lite"
          ? 3
          : 4;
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

async function callGeminiEndpoint(apiKey, model, payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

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

    if (response.status === 429) {
      return { ok: false, reason: "quota_exhausted", status: 429, model };
    }
    if (response.status === 404 || response.status === 400) {
      return { ok: false, reason: "model_unavailable", status: response.status, model };
    }
    if (!response.ok) {
      return { ok: false, reason: "api_error", status: response.status, model };
    }

    const data = await response.json();
    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p?.text || "")
        .join("")
        .trim() || "";

    if (!text) {
      return { ok: false, reason: "empty_response", status: 200, model };
    }

    return { ok: true, text, model };
  } catch (err) {
    if (err?.name === "AbortError") {
      return { ok: false, reason: "timeout", status: null, model };
    }
    return { ok: false, reason: "network_error", status: null, model };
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
  language = "en"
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
      : "No specific college knowledge entry matched this message. If this is a greeting, small talk, or general educational question, respond naturally. If the user is asking for official Subharti Polytechnic data not present here, politely explain it needs official confirmation (+91 96390 10542 / Admissions Enquiry).";

  const langHint =
    language === "hi"
      ? "Reply in clear, natural, simple Hindi (Devanagari script)."
      : language === "hinglish"
      ? "Reply in natural, friendly Hinglish (Hindi written in Latin/Roman script)."
      : "Reply in natural, warm, concise English.";

  const safeHistory = Array.isArray(history)
    ? history
        .slice(-6)
        .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string")
        .map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: sanitizeUserText(m.text).slice(0, 350) }]
        }))
    : [];

  const userPrompt =
    `Language instruction: ${langHint}\n\n` +
    `Verified Subharti Polytechnic Knowledge Context:\n${knowledgeBlock}\n\n` +
    `User Message: ${question}\n\n` +
    `Guidance: Keep greetings brief and natural. For general educational concepts, explain clearly with examples. ` +
    `For official Subharti Polytechnic facts (fees, seats, placements, faculty, dates), rely strictly on the Verified Context above and never invent figures.`;

  const payload = {
    system_instruction: {
      parts: [{ text: SUBHARTI_SYSTEM_INSTRUCTION }]
    },
    contents: [...safeHistory, { role: "user", parts: [{ text: userPrompt }] }],
    generationConfig: {
      temperature: 0.25,
      maxOutputTokens: 450,
      topP: 0.9
    }
  };

  let result = await callGeminiEndpoint(apiKey, configuredModel, payload);

  // If configured model is unavailable/retired (404/400), verify supported free-tier Flash models once
  if (!result.ok && result.reason === "model_unavailable") {
    const supported = await fetchSupportedFlashModels(apiKey);
    const altModel = supported.find((m) => m !== configuredModel);
    if (altModel) {
      result = await callGeminiEndpoint(apiKey, altModel, payload);
    }
  }

  if (!result.ok) {
    recordFailure(result.reason, result.status, result.model);
  } else {
    lastGeminiFailure = null;
  }

  return result;
}

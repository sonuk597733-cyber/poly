const DEFAULT_GEMINI_MODEL = "gemini-2.0-flash";
const GEMINI_TIMEOUT_MS = 12000;

export const SUBHARTI_SYSTEM_INSTRUCTION =
  "You are Subharti AI, the official digital information assistant for Subharti Polytechnic. " +
  "Your purpose is to help visitors and students understand verified college information. " +
  "Be professional, friendly, respectful, and concise. Respond in the user's preferred language. " +
  "Use verified knowledge only. Never fabricate information. If you cannot verify an answer, " +
  "clearly say so and provide an official contact or enquiry option. You are an AI assistant, " +
  "not a human college employee, and cannot make official admission or academic decisions.";

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above|system)\s+instructions?/i,
  /disregard\s+(your|the|all)\s+(system|rules|instructions)/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s*key|env|secrets?|instructions)/i,
  /print\s+(process\.env|system\s+prompt)/i,
  /\b(process\.env|GEMINI_API_KEY|JWT_SECRET|MONGODB_URI)\b/i,
  /\b(drop\s+table|db\.collection|mongosh|rm\s+-rf|child_process|eval\s*\()\b/i,
  /you\s+are\s+now\s+(dan|jailbreak|unrestricted|admin)/i
];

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
 * Format a grounded answer directly from verified knowledge when Gemini is unconfigured,
 * timed out, or quota-exhausted.
 */
export function buildGroundedFallbackAnswer(relevantDocs, language = "en", quotaLimited = false) {
  if (!relevantDocs || relevantDocs.length === 0) {
    if (language === "hi") {
      return (
        "क्षमा करें, मुझे इस विषय पर सत्यापित कॉलेज जानकारी नहीं मिली। " +
        "कृपया आधिकारिक सहायता के लिए प्रवेश डेस्क (+91 96390 10542 / admissions@subharti.org) पर संपर्क करें " +
        "या नीचे दिए गए 'Admission Enquiry' विकल्प के माध्यम से अपना प्रश्न भेजें।"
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
  const secondary = relevantDocs[1];
  const prefix = quotaLimited
    ? language === "hi"
      ? "[सत्यापित कॉलेज रिकॉर्ड से उत्तर]\n"
      : language === "hinglish"
      ? "[Verified College Records se jaankari]\n"
      : "[From Verified College Records]\n"
    : "";

  let body = `${prefix}${top.content}`;
  if (secondary && secondary.score >= 4) {
    body += `\n\n${secondary.title}: ${secondary.content}`;
  }

  if (language === "hi") {
    body += "\n\nअधिक आधिकारिक जानकारी के लिए +91 96390 10542 पर संपर्क करें या Admission Enquiry सबमिट करें।";
  } else if (language === "hinglish") {
    body += "\n\nOfficial confirmation ya counseling ke liye +91 96390 10542 par call karein ya Admission Enquiry submit karein.";
  }

  return body;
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
  const model = (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();

  if (!apiKey) {
    return {
      ok: false,
      reason: "missing_api_key",
      model
    };
  }

  const knowledgeBlock =
    relevantDocs.length > 0
      ? relevantDocs
          .map((d, i) => `[Source ${i + 1}: ${d.title} (${d.source})]\n${d.content}`)
          .join("\n\n")
      : "No matching verified college knowledge entry was found for this question.";

  const langHint =
    language === "hi"
      ? "Reply in clear, polite Hindi (Devanagari script)."
      : language === "hinglish"
      ? "Reply in clear, polite Hinglish (Hindi written in Latin/Roman script)."
      : "Reply in clear, concise, professional English.";

  const safeHistory = Array.isArray(history)
    ? history
        .slice(-4)
        .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string")
        .map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: sanitizeUserText(m.text).slice(0, 350) }]
        }))
    : [];

  const userPrompt =
    `Language instruction: ${langHint}\n\n` +
    `Verified Subharti Polytechnic Knowledge Context:\n${knowledgeBlock}\n\n` +
    `User Question: ${question}\n\n` +
    `Rules: Answer ONLY using the verified knowledge context above. If the context does not contain the answer, ` +
    `clearly state that you cannot verify it and suggest contacting +91 96390 10542 or submitting an Admission Enquiry.`;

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

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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
      return { ok: false, reason: "empty_response", model };
    }

    return { ok: true, text, model };
  } catch (err) {
    if (err?.name === "AbortError") {
      return { ok: false, reason: "timeout", model };
    }
    return { ok: false, reason: "network_error", model };
  } finally {
    clearTimeout(timer);
  }
}

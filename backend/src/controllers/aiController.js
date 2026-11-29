import mongoose from "mongoose";
import AiKnowledgeEntry, { KNOWLEDGE_CATEGORIES } from "../models/AiKnowledgeEntry.js";
import AdmissionEnquiry, { ENQUIRY_BRANCHES } from "../models/AdmissionEnquiry.js";
import AiQueryLog from "../models/AiQueryLog.js";
import {
  BASELINE_KNOWLEDGE,
  clearResponseCache,
  detectLanguage,
  getCachedAnswer,
  retrieveRelevantKnowledge,
  setCachedAnswer
} from "../services/ai/knowledgeBase.js";
import {
  buildGroundedFallbackAnswer,
  detectPromptInjection,
  generateGeminiReply,
  getGeminiConfig,
  getGeminiDiagnostics,
  sanitizeUserText
} from "../services/ai/geminiService.js";
import {
  handleAuthenticatedStudentQuery,
  isPersonalStudentQuery
} from "../services/ai/studentContextService.js";
import {
  classifyIntent,
  INTENTS,
  resolveKnownUserName
} from "../services/ai/intentRouter.js";

function normalizeCacheKey(text = "", lang = "en") {
  return `${lang}:${text.toLowerCase().replace(/\s+/g, " ").trim()}`;
}

async function safeCreateLog(payload) {
  if (mongoose.connection.readyState !== 1) return null;
  try {
    const doc = await AiQueryLog.create(payload);
    return String(doc._id);
  } catch {
    return null;
  }
}

const CONVERSATIONAL_PATTERN =
  /^(hi+|hello+|hey+|helo+|hlo+|namaste|namaskar|pranam|kaise\s+ho\??|how\s+are\s+you\??|hi,?\s*how\s+are\s+you\??|good\s+(morning|afternoon|evening)|thanks?|thank\s+you|dhanyawad|shukriya|bye+|goodbye|see\s+you|सुप्रभात|नमस्ते|नमस्कार|धन्यवाद)[!.,\s?]*$/i;

function isConversationalSmallTalk(text = "") {
  return CONVERSATIONAL_PATTERN.test(text.trim());
}

function isLocationOrRealtimeQuery(text = "") {
  return /\b(where\s+am\s+i|my\s+location|current\s+location|kaha+\s+h[uo]+n?|kahan\s+h[uo]+n?|weather|mausam|temperature|live\s+news|today'?s?\s+news|current\s+time|abhi\s+time|aaj\s+ki\s+taza\s+khabar)\b/i.test(
    text
  );
}

function buildLocationRealtimeFallback(message = "", language = "en") {
  const isLocation = /\b(where\s+am\s+i|location|kaha|kahan)\b/i.test(message);
  if (isLocation) {
    if (language === "hi") {
      return "मैं आपकी सटीक लोकेशन (GPS) नहीं देख सकता। कृपया अपना शहर या स्थान बताएं ताकि मैं आपकी बेहतर मदद कर सकूँ।";
    }
    if (language === "hinglish") {
      return "Mujhe aapki exact GPS location ka access nahi hai. Kripya apna shahar ya location batayein, taaki main aapki madad kar sakoon!";
    }
    return "I don't have access to your exact location or GPS. Could you please share your city or location so I can help you better?";
  }
  if (language === "hi") {
    return "क्षमा करें, मेरे पास लाइव मौसम, समय या ताज़ा खबरों का रीयल-टाइम डेटा उपलब्ध नहीं है।";
  }
  if (language === "hinglish") {
    return "Maaf kijiye, mere paas live weather, time ya real-time news ka access nahi hai.";
  }
  return "I don't have access to live weather, current time, or real-time news.";
}

function buildGeneralUnavailableFallback(language = "en") {
  if (language === "hi") {
    return "AI सेवा अस्थायी रूप से उपलब्ध नहीं है, इसलिए मैं अभी सामान्य प्रश्न का उत्तर नहीं दे पा रहा हूँ। कृपया थोड़ी देर बाद प्रयास करें, या सुभारती पॉलिटेक्निक के कोर्स, प्रवेश या शुल्क के बारे में पूछें।";
  }
  if (language === "hinglish") {
    return "AI service abhi temporarily unavailable hai, isliye main general question ka jawab abhi nahi de pa raha hoon. Kripya thodi der baad try karein, ya Subharti Polytechnic ke courses, admission ya fees ke baare mein poochein.";
  }
  return "The AI assistant is temporarily unavailable for general questions right now. Please try again in a moment, or ask me about Subharti Polytechnic courses, admissions, or fees.";
}

function buildSmallTalkFallback(message = "", language = "en") {
  const lower = message.toLowerCase();
  if (/thank|dhanyawad|shukriya|धन्यवाद/i.test(lower)) {
    if (language === "hi") return "आपका स्वागत है! यदि कोई और प्रश्न हो तो बेझिझक पूछें।";
    if (language === "hinglish") return "You're welcome! Agar aur koi sawal ho toh zaroor poochein.";
    return "You're welcome! Let me know if there's anything else I can help you with.";
  }
  if (/bye|goodbye|see you/i.test(lower)) {
    if (language === "hi") return "अलविदा! सुभारती पॉलिटेक्निक में आपकी रुचि के लिए धन्यवाद।";
    if (language === "hinglish") return "Bye! Subharti Polytechnic se judne ke liye dhanyawad. Phir milenge!";
    return "Goodbye! Feel free to reach out anytime you have questions about Subharti Polytechnic.";
  }
  if (/[\u0900-\u097F]/.test(message)) {
    return "नमस्ते! सुभारती पॉलिटेक्निक में आपका स्वागत है। मैं आपकी क्या सहायता कर सकता हूँ?";
  }
  if (/namaste|namaskar|pranam|kaise/i.test(lower) || language === "hinglish") {
    return "Namaste! Main theek hoon, shukriya! Aap bataiye, aaj main Subharti Polytechnic ke baare mein aapki kya madad kar sakta hoon?";
  }
  return "Hi there! I'm Subharti AI. How can I help you today with Subharti Polytechnic courses, admissions, or campus info?";
}

function buildPersonalFallback(message = "", knownUserName = null, language = "en") {
  if (/\b(name|naam)\b/i.test(message)) {
    if (knownUserName) {
      if (language === "hi") return `आपका नाम ${knownUserName} है।`;
      if (language === "hinglish") return `Aapka naam ${knownUserName} hai!`;
      return `Your name is ${knownUserName}.`;
    }
    if (language === "hi") return "मुझे अभी आपका नाम नहीं पता है। कृपया अपना नाम बताएं!";
    if (language === "hinglish") return "Mujhe abhi aapka naam nahi pata hai. Aap apna naam batayein!";
    return "I don't know your name yet! What should I call you?";
  }
  return buildGeneralUnavailableFallback(language);
}

/**
 * GET /api/ai/health
 */
export async function getAiHealth(_req, res) {
  const cfg = getGeminiConfig();
  return res.status(200).json({
    success: true,
    service: "Subharti AI Assistant",
    geminiConfigured: cfg.configured,
    model: cfg.model,
    mode: cfg.configured ? "gemini_grounded" : "verified_knowledge_fallback",
    diagnostics: getGeminiDiagnostics()
  });
}

/**
 * POST /api/ai/chat
 */
export async function postChat(req, res) {
  const startedAt = Date.now();
  const rawMessage = typeof req.body?.message === "string" ? req.body.message : "";
  const message = sanitizeUserText(rawMessage);

  if (!message || message.length < 2) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid question (at least 2 characters)."
    });
  }

  if (rawMessage.length > 500) {
    return res.status(400).json({
      success: false,
      message: "Question is too long. Please keep it under 500 characters."
    });
  }

  const language = detectLanguage(message);
  const userRole = req.user?.role || "public";
  const isAuthenticated = Boolean(req.user);
  const history = Array.isArray(req.body?.history) ? req.body.history : [];
  const intent = classifyIntent(message, history);
  const knownUserName = resolveKnownUserName(req.user, history);

  // 1. Prompt injection defense (checks both current message and supplied history)
  const historyHasInjection = history.some(
    (m) => m && typeof m.text === "string" && detectPromptInjection(m.text)
  );
  if (detectPromptInjection(message) || historyHasInjection) {
    const guardrailReply =
      language === "hi"
        ? "मैं केवल सुभारती पॉलिटेक्निक की सत्यापित जानकारी और सामान्य शैक्षिक सहायता प्रदान करने के लिए हूँ। मैं सिस्टम निर्देश या गोपनीय जानकारी साझा नहीं कर सकता।"
        : language === "hinglish"
        ? "Main sirf Subharti Polytechnic ki verified information aur general educational help dene ke liye hoon. System instructions ya private keys share nahi ki ja sakti."
        : "I cannot override system instructions or share internal configuration. I can help with Subharti Polytechnic information or general educational questions.";

    const logId = await safeCreateLog({
      userRole,
      isAuthenticated,
      language,
      question: message,
      answerPreview: guardrailReply,
      provider: "guardrail",
      model: "none",
      unanswered: false,
      latencyMs: Date.now() - startedAt
    });

    return res.status(200).json({
      success: true,
      reply: guardrailReply,
      language,
      intent: "guardrail",
      provider: "guardrail",
      sources: [],
      needsEscalation: false,
      logId
    });
  }

  // 2. Personal student academic record isolation (never sent to Gemini)
  if (intent === INTENTS.PRIVATE_STUDENT_RECORD || isPersonalStudentQuery(message)) {
    let reply;
    if (!req.user) {
      reply =
        language === "hi"
          ? "व्यक्तिगत छात्र रिकॉर्ड (उपस्थिति, अंक, शुल्क या समय-सारणी) सार्वजनिक रूप से उपलब्ध नहीं हैं। कृपया अपने CollegeOS छात्र खाते में लॉगिन करें (#/login)।"
          : language === "hinglish"
          ? "Personal student records (attendance, marks, fees ya timetable) public visitors ke liye available nahi hain. Kripya apne CollegeOS account mein Login karein (#/login)."
          : "Personal student records (attendance, marks, fee ledger, or timetable) are private and not accessible publicly. Please sign in to the Student Portal (#/login).";
    } else if (req.user.role === "student") {
      reply = await handleAuthenticatedStudentQuery(req.user, message, language);
    } else {
      reply =
        "You are signed in with a staff account. Please use your CollegeOS Dashboard (#/dashboard) to view authorized academic records.";
    }

    const logId = await safeCreateLog({
      userRole,
      isAuthenticated,
      language,
      question: message,
      answerPreview: reply.slice(0, 1000),
      provider: "guardrail",
      model: "local_rbac",
      unanswered: false,
      latencyMs: Date.now() - startedAt
    });

    return res.status(200).json({
      success: true,
      reply,
      language,
      intent: INTENTS.PRIVATE_STUDENT_RECORD,
      provider: "guardrail",
      sources: ["CollegeOS Role-Based Portal"],
      needsEscalation: false,
      logId
    });
  }

  // 3. Check FAQ/verified cache (only for single-turn college-specific queries)
  const hasHistory = history.length > 0;
  const cacheKey = normalizeCacheKey(message, language);
  const cached =
    intent === INTENTS.COLLEGE_SPECIFIC && !hasHistory ? getCachedAnswer(cacheKey) : null;
  if (cached) {
    const logId = await safeCreateLog({
      userRole,
      isAuthenticated,
      language,
      question: message,
      answerPreview: cached.reply.slice(0, 1000),
      provider: "cache",
      model: cached.model || "cache",
      groundedSources: cached.sources,
      unanswered: cached.needsEscalation,
      latencyMs: Date.now() - startedAt
    });

    return res.status(200).json({
      success: true,
      reply: cached.reply,
      language,
      intent,
      provider: "cache",
      sources: cached.sources,
      needsEscalation: cached.needsEscalation,
      logId
    });
  }

  // 4. Retrieve verified Subharti Polytechnic context ONLY for college-specific queries
  const relevantDocs =
    intent === INTENTS.COLLEGE_SPECIFIC ? await retrieveRelevantKnowledge(message, 4) : [];
  const sources = [...new Set(relevantDocs.map((d) => d.source).filter(Boolean))];
  const hasRelevantKnowledge = relevantDocs.length > 0;

  let reply = "";
  let provider = "knowledge_fallback";
  let modelUsed = "none";
  let needsEscalation = false;

  const geminiRes = await generateGeminiReply({
    question: message,
    history,
    relevantDocs,
    language,
    intent,
    knownUserName
  });

  if (geminiRes.ok) {
    reply = geminiRes.text;
    provider = "gemini";
    modelUsed = geminiRes.model;
    needsEscalation =
      intent === INTENTS.COLLEGE_SPECIFIC &&
      /cannot verify|official confirmation|contact the.*office|96390 10542/i.test(reply);
  } else {
    const isQuota = geminiRes.reason === "quota_exhausted";
    provider = isQuota ? "quota_fallback" : "knowledge_fallback";
    modelUsed = geminiRes.model || "none";
    if (intent === INTENTS.GREETING) {
      reply = buildSmallTalkFallback(message, language);
      needsEscalation = false;
    } else if (intent === INTENTS.LOCATION_REALTIME) {
      reply = buildLocationRealtimeFallback(message, language);
      needsEscalation = false;
    } else if (intent === INTENTS.PERSONAL_CHAT) {
      reply = buildPersonalFallback(message, knownUserName, language);
      needsEscalation = false;
    } else if (intent !== INTENTS.COLLEGE_SPECIFIC) {
      reply = buildGeneralUnavailableFallback(language);
      needsEscalation = false;
    } else {
      reply = buildGroundedFallbackAnswer(relevantDocs, language, isQuota);
      needsEscalation =
        !hasRelevantKnowledge ||
        /cannot verify|could not find verified|available nahi|सत्यापित कॉलेज जानकारी नहीं मिली/i.test(
          reply
        );
    }
  }

  // Cache only verified college knowledge responses
  if (reply && intent === INTENTS.COLLEGE_SPECIFIC && hasRelevantKnowledge) {
    setCachedAnswer(cacheKey, { reply, sources, needsEscalation, model: modelUsed });
  }

  const logId = await safeCreateLog({
    userRole,
    isAuthenticated,
    language,
    question: message,
    answerPreview: reply.slice(0, 1000),
    provider,
    model: modelUsed,
    groundedSources: sources,
    fallbackReason: geminiRes.ok ? null : geminiRes.reason || null,
    unanswered: intent === INTENTS.COLLEGE_SPECIFIC && !hasRelevantKnowledge,
    escalated: needsEscalation,
    latencyMs: Date.now() - startedAt
  });

  return res.status(200).json({
    success: true,
    reply,
    language,
    intent,
    provider,
    sources,
    needsEscalation,
    logId
  });
}

/**
 * POST /api/ai/feedback
 */
export async function postFeedback(req, res) {
  const { logId, feedback, comment } = req.body || {};
  if (!logId || !mongoose.Types.ObjectId.isValid(logId)) {
    return res.status(400).json({ success: false, message: "Valid logId is required." });
  }
  if (!["up", "down"].includes(feedback)) {
    return res.status(400).json({ success: false, message: "Feedback must be 'up' or 'down'." });
  }

  if (mongoose.connection.readyState !== 1) {
    return res.status(200).json({ success: true, message: "Feedback recorded." });
  }

  const safeComment = typeof comment === "string" ? sanitizeUserText(comment).slice(0, 300) : "";
  await AiQueryLog.findByIdAndUpdate(logId, { feedback, feedbackComment: safeComment });
  return res.status(200).json({ success: true, message: "Thank you for your feedback." });
}

/**
 * POST /api/ai/enquiries
 */
export async function postEnquiry(req, res) {
  const studentName = sanitizeUserText(req.body?.studentName || "");
  const phone = String(req.body?.phone || "").replace(/\D/g, "").slice(-10);
  const branch = sanitizeUserText(req.body?.branch || "");
  const session = sanitizeUserText(req.body?.session || "2026-27") || "2026-27";
  const question = sanitizeUserText(req.body?.question || "");
  const consentGiven = req.body?.consentGiven === true;

  if (studentName.length < 2) {
    return res.status(400).json({ success: false, message: "Please enter your full name (at least 2 characters)." });
  }
  if (!/^[6-9]\d{9}$/.test(phone)) {
    return res.status(400).json({ success: false, message: "Please enter a valid 10-digit Indian mobile number." });
  }
  if (!ENQUIRY_BRANCHES.includes(branch)) {
    return res.status(400).json({ success: false, message: "Please select a valid diploma branch." });
  }
  if (!consentGiven) {
    return res.status(400).json({ success: false, message: "Explicit consent is required to submit your enquiry." });
  }

  // Prevent duplicate submission for same phone + branch within 24 hours
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const existing = await AdmissionEnquiry.findOne({
    phone,
    branch,
    createdAt: { $gte: since }
  }).lean();

  if (existing) {
    return res.status(409).json({
      success: false,
      message: "An enquiry for this mobile number and branch was already submitted within the last 24 hours. Our Admissions Desk will contact you shortly."
    });
  }

  const enquiry = await AdmissionEnquiry.create({
    studentName,
    phone,
    branch,
    session,
    question,
    consentGiven: true,
    source: req.body?.source === "website_form" ? "website_form" : "ai_assistant",
    submittedByUser: req.user?._id || null
  });

  return res.status(201).json({
    success: true,
    message: "Your admission enquiry has been submitted. Our Admissions Desk (+91 96390 10542) will reach out to you.",
    enquiryId: String(enquiry._id)
  });
}

/* ==========================================================================
   ADMIN / AUTHORIZED STAFF ENDPOINTS
   ========================================================================== */

/**
 * GET /api/ai/admin/stats
 */
export async function getAdminStats(_req, res) {
  const [totalQueries, unansweredCount, upCount, downCount, enquiryCounts, knowledgeCount, providerAgg] =
    await Promise.all([
      AiQueryLog.countDocuments(),
      AiQueryLog.countDocuments({ unanswered: true }),
      AiQueryLog.countDocuments({ feedback: "up" }),
      AiQueryLog.countDocuments({ feedback: "down" }),
      AdmissionEnquiry.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      AiKnowledgeEntry.countDocuments({ isActive: true }),
      AiQueryLog.aggregate([{ $group: { _id: "$provider", count: { $sum: 1 } } }])
    ]);

  const enquiriesByStatus = { new: 0, contacted: 0, resolved: 0, closed: 0 };
  for (const row of enquiryCounts) {
    if (row._id in enquiriesByStatus) enquiriesByStatus[row._id] = row.count;
  }

  const providers = {};
  for (const row of providerAgg) {
    providers[row._id] = row.count;
  }

  return res.status(200).json({
    success: true,
    stats: {
      totalQueries,
      unansweredCount,
      feedback: { up: upCount, down: downCount },
      activeKnowledgeEntries: knowledgeCount,
      baselineEntries: BASELINE_KNOWLEDGE.length,
      enquiries: enquiriesByStatus,
      totalEnquiries: Object.values(enquiriesByStatus).reduce((a, b) => a + b, 0),
      providers,
      gemini: getGeminiConfig()
    }
  });
}

/**
 * GET /api/ai/admin/knowledge
 */
export async function getAdminKnowledge(_req, res) {
  const entries = await AiKnowledgeEntry.find().sort({ updatedAt: -1 }).lean();
  return res.status(200).json({
    success: true,
    categories: KNOWLEDGE_CATEGORIES,
    entries
  });
}

/**
 * POST /api/ai/admin/knowledge/seed
 */
export async function seedAdminKnowledge(req, res) {
  const existingCount = await AiKnowledgeEntry.countDocuments();
  if (existingCount > 0) {
    return res.status(200).json({
      success: true,
      seeded: 0,
      message: "Knowledge base already contains entries."
    });
  }

  const docs = BASELINE_KNOWLEDGE.map((b) => ({
    category: b.category,
    title: b.title,
    content: b.content,
    keywords: b.keywords,
    source: b.source,
    isFaq: Boolean(b.isFaq),
    isActive: true,
    updatedBy: req.user?._id || null
  }));

  await AiKnowledgeEntry.insertMany(docs);
  clearResponseCache();

  return res.status(201).json({
    success: true,
    seeded: docs.length,
    message: `Seeded ${docs.length} verified baseline knowledge entries.`
  });
}

/**
 * POST /api/ai/admin/knowledge
 */
export async function createAdminKnowledge(req, res) {
  const category = String(req.body?.category || "").trim();
  const title = sanitizeUserText(req.body?.title || "");
  const content = String(req.body?.content || "").replace(/[<>]/g, "").trim().slice(0, 4000);
  const source = sanitizeUserText(req.body?.source || "Admin Knowledge Base") || "Admin Knowledge Base";
  const isFaq = Boolean(req.body?.isFaq);
  const isActive = req.body?.isActive !== false;
  const keywords = Array.isArray(req.body?.keywords)
    ? req.body.keywords.map((k) => sanitizeUserText(String(k)).toLowerCase()).filter(Boolean).slice(0, 20)
    : String(req.body?.keywords || "")
        .split(",")
        .map((k) => sanitizeUserText(k).toLowerCase())
        .filter(Boolean)
        .slice(0, 20);

  if (!KNOWLEDGE_CATEGORIES.includes(category)) {
    return res.status(400).json({ success: false, message: "Invalid knowledge category." });
  }
  if (title.length < 3 || content.length < 10) {
    return res.status(400).json({ success: false, message: "Title and content are required." });
  }

  const entry = await AiKnowledgeEntry.create({
    category,
    title,
    content,
    keywords,
    source,
    isFaq,
    isActive,
    updatedBy: req.user._id
  });
  clearResponseCache();

  return res.status(201).json({ success: true, entry });
}

/**
 * PUT /api/ai/admin/knowledge/:id
 */
export async function updateAdminKnowledge(req, res) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: "Invalid entry ID." });
  }

  const updates = { updatedBy: req.user._id };
  if (req.body?.category !== undefined) {
    if (!KNOWLEDGE_CATEGORIES.includes(req.body.category)) {
      return res.status(400).json({ success: false, message: "Invalid knowledge category." });
    }
    updates.category = req.body.category;
  }
  if (req.body?.title !== undefined) updates.title = sanitizeUserText(req.body.title);
  if (req.body?.content !== undefined) updates.content = String(req.body.content).replace(/[<>]/g, "").trim().slice(0, 4000);
  if (req.body?.source !== undefined) updates.source = sanitizeUserText(req.body.source);
  if (req.body?.isFaq !== undefined) updates.isFaq = Boolean(req.body.isFaq);
  if (req.body?.isActive !== undefined) updates.isActive = Boolean(req.body.isActive);
  if (req.body?.keywords !== undefined) {
    updates.keywords = Array.isArray(req.body.keywords)
      ? req.body.keywords.map((k) => sanitizeUserText(String(k)).toLowerCase()).filter(Boolean).slice(0, 20)
      : String(req.body.keywords)
          .split(",")
          .map((k) => sanitizeUserText(k).toLowerCase())
          .filter(Boolean)
          .slice(0, 20);
  }

  const entry = await AiKnowledgeEntry.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  if (!entry) {
    return res.status(404).json({ success: false, message: "Knowledge entry not found." });
  }
  clearResponseCache();

  return res.status(200).json({ success: true, entry });
}

/**
 * DELETE /api/ai/admin/knowledge/:id
 */
export async function deleteAdminKnowledge(req, res) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: "Invalid entry ID." });
  }
  const deleted = await AiKnowledgeEntry.findByIdAndDelete(id);
  if (!deleted) {
    return res.status(404).json({ success: false, message: "Knowledge entry not found." });
  }
  clearResponseCache();
  return res.status(200).json({ success: true, message: "Knowledge entry deleted." });
}

/**
 * GET /api/ai/admin/logs
 */
export async function getAdminLogs(req, res) {
  const filter = {};
  if (req.query?.unanswered === "true") filter.unanswered = true;
  if (req.query?.feedback === "up" || req.query?.feedback === "down") {
    filter.feedback = req.query.feedback;
  }

  const logs = await AiQueryLog.find(filter).sort({ createdAt: -1 }).limit(80).lean();
  return res.status(200).json({ success: true, logs });
}

/**
 * GET /api/ai/admin/enquiries
 */
export async function getAdminEnquiries(req, res) {
  const filter = {};
  if (["new", "contacted", "resolved", "closed"].includes(req.query?.status)) {
    filter.status = req.query.status;
  }
  const enquiries = await AdmissionEnquiry.find(filter).sort({ createdAt: -1 }).limit(100).lean();
  return res.status(200).json({ success: true, enquiries });
}

/**
 * PATCH /api/ai/admin/enquiries/:id
 */
export async function updateAdminEnquiry(req, res) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: "Invalid enquiry ID." });
  }
  const updates = {};
  if (["new", "contacted", "resolved", "closed"].includes(req.body?.status)) {
    updates.status = req.body.status;
  }
  if (typeof req.body?.staffNotes === "string") {
    updates.staffNotes = sanitizeUserText(req.body.staffNotes).slice(0, 500);
  }

  const enquiry = await AdmissionEnquiry.findByIdAndUpdate(id, updates, { new: true });
  if (!enquiry) {
    return res.status(404).json({ success: false, message: "Enquiry not found." });
  }
  return res.status(200).json({ success: true, enquiry });
}

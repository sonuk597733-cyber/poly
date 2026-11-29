/**
 * Lightweight, extensible intent classification for Subharti AI.
 * Separates general conversation, coding/education, personal memory,
 * location/real-time queries, private student records, and college-specific queries
 * so zero KB matches never block general Gemini answers.
 */

export const INTENTS = {
  GREETING: "greeting",
  PERSONAL_CHAT: "personal_chat",
  PRIVATE_STUDENT_RECORD: "private_student_record",
  LOCATION_REALTIME: "location_realtime",
  FOLLOW_UP: "follow_up",
  COLLEGE_SPECIFIC: "college_specific",
  CODING_EDUCATION: "coding_education",
  GENERAL: "general"
};

const GREETING_RE =
  /^(hi+|hello+|hey+|helo+|hlo+|namaste|namaskar|pranam|kaise\s+ho\??|how\s+are\s+you\??|hi,?\s*how\s+are\s+you\??|good\s+(morning|afternoon|evening)|thanks?|thank\s+you|dhanyawad|shukriya|bye+|goodbye|see\s+you|ok+|okay|cool|great|सुप्रभात|नमस्ते|नमस्कार|धन्यवाद)[!.,\s?]*$/i;

const PERSONAL_CHAT_RE =
  /\b(what\s+is\s+my\s+name|do\s+you\s+know\s+my\s+name|who\s+am\s+i|mera\s+naam\s+kya|what\s+did\s+i\s+ask(\s+earlier)?|maine\s+kya\s+poocha)\b/i;

const PRIVATE_STUDENT_RE = [
  /\b(my|meri|mera|mere)\s+(attendance|marks|result|results|fee\s+due|fee\s+ledger|timetable|schedule|profile|roll\s*no|roll\s*number|backlogs?)\b/i,
  /\b(attendance|marks|result|results|fee\s+due|timetable|student\s+record|phone\s+number|email\s+address)\b.*\b(student|roll|enrollment|id)\b/i,
  /\b(other|another)\s+student('?s)?\b/i,
  /\bstudent('?s)?\s+(attendance|marks|results?|fees?|phone|email|profile|records?)\b/i
];

const LOCATION_REALTIME_RE =
  /\b(where\s+am\s+i|my\s+location|current\s+location|kaha+\s+h[uo]+n?|kahan\s+h[uo]+n?|weather|mausam|temperature|forecast|live\s+news|today'?s?\s+news|current\s+time|abhi\s+time|aaj\s+ki\s+taza\s+khabar|live\s+score)\b/i;

const FOLLOW_UP_RE =
  /^(explain\s+(that|it)\s+again|continue(\s+please)?|tell\s+me\s+more|more\s+details|give\s+(an\s+)?example|why\??|how\??|phir\s+se\s+batao|aur\s+batao|samjhao\s+dobara|aage\s+batao)[!.,\s?]*$/i;

const CODING_EDUCATION_RE =
  /\b(html|css|javascript|js|react|node\.?js|express|mongodb|python|java|c\+\+|sql|subnetting|ip\s+address|osi\s+model|tcp|http|api|algorithm|data\s+structure|operating\s+system|dbms|recursion|component|function|loop|debug|error|syntax|what\s+is\s+ai|artificial\s+intelligence|machine\s+learning|physics|chemistry|math|calculus|algebra)\b/i;

const COLLEGE_EXPLICIT_RE =
  /\b(subharti|svsu|polytechnic|meerut\s+campus|admissions?|apply\s+now|lateral\s+entry|scholarships?|tuition|fee\s+structure|admission\s+fees?|hostel|faculty|professors?|hod|placements?|recruiters?|t&p|technovision|campus\s+tour|360\s*tour|notices?|syllabus|branches?\b|diploma\s+courses?|courses?\s+(are\s+)?(available|offered)|cse\s+ke\s+baare|college\s+(uniform|dress|timing|bus|fees?|courses?))\b/i;

export function classifyIntent(message = "", history = []) {
  const text = message.trim();

  if (GREETING_RE.test(text)) {
    return INTENTS.GREETING;
  }

  if (PRIVATE_STUDENT_RE.some((re) => re.test(text))) {
    return INTENTS.PRIVATE_STUDENT_RECORD;
  }

  if (PERSONAL_CHAT_RE.test(text)) {
    return INTENTS.PERSONAL_CHAT;
  }

  if (LOCATION_REALTIME_RE.test(text)) {
    return INTENTS.LOCATION_REALTIME;
  }

  if (FOLLOW_UP_RE.test(text) && Array.isArray(history) && history.length > 0) {
    return INTENTS.FOLLOW_UP;
  }

  // Explicit college-specific markers take precedence over generic coding words (e.g. "Mujhe CSE ke baare mein batao")
  if (COLLEGE_EXPLICIT_RE.test(text)) {
    return INTENTS.COLLEGE_SPECIFIC;
  }

  if (CODING_EDUCATION_RE.test(text)) {
    return INTENTS.CODING_EDUCATION;
  }

  return INTENTS.GENERAL;
}

/**
 * Extract user's name ONLY if explicitly stated in current conversation history
 * or provided via verified authenticated user object. Never invents a name.
 */
export function resolveKnownUserName(user, history = []) {
  if (user?.fullName) {
    return user.fullName;
  }
  if (!Array.isArray(history)) return null;
  for (let i = history.length - 1; i >= 0; i--) {
    const turn = history[i];
    if (turn?.role === "user" && typeof turn.text === "string") {
      const m = turn.text.match(/\b(?:my\s+name\s+is|i\s+am|mera\s+naam)\s+([A-Za-z\u0900-\u097F]{2,30})\b/i);
      if (m && !/^(asking|here|student|user|fine|good|okay|ok|admin|system|root|principal|hod)$/i.test(m[1])) {
        return m[1];
      }
    }
  }
  return null;
}

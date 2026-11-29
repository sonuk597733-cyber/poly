import mongoose from "mongoose";
import AiKnowledgeEntry from "../../models/AiKnowledgeEntry.js";
import Notice from "../../models/Notice.js";

/**
 * Verified baseline knowledge base for Subharti Polytechnic.
 * Extracted directly from verified website institutional records.
 */
export const BASELINE_KNOWLEDGE = [
  {
    id: "kb-overview",
    category: "overview",
    title: "About Subharti Polytechnic College",
    content:
      "Subharti Polytechnic College (Estd. 2008) is an AICTE-approved constituent polytechnic of Swami Vivekanand Subharti University (SVSU), Meerut, Uttar Pradesh. Located at Subhartipuram, NH-58, Delhi-Haridwar Bypass Road, Meerut, UP 250005. It focuses on practical hands-on engineering education, certified industrial workshops, and career placement across 5 core diploma branches.",
    keywords: ["about", "svsu", "university", "aicte", "established", "2008", "meerut", "overview", "introduction", "history"],
    source: "Institutional Overview",
    isFaq: false
  },
  {
    id: "kb-courses",
    category: "courses",
    title: "Engineering Diploma Programs & Branches",
    content:
      "Subharti Polytechnic offers 5 AICTE-approved 3-Year (6-Semester) Diploma programs (and 2-Year Lateral Entry): 1) Computer Science & Engineering (CSE); 2) Mechanical Engineering (ME); 3) Electrical Engineering (EE); 4) Civil Engineering (CE); 5) Electronics & Communication Engineering (ECE). Website showcase figures list 60 seats per branch and average placements between ₹ 4.0–₹ 6.4 LPA (requiring official office verification).",
    keywords: ["courses", "branches", "programs", "diploma", "cse", "computer science", "mechanical", "electrical", "civil", "electronics", "ece", "seats", "duration"],
    source: "Academic Programs (Verify with Admissions)",
    isFaq: true
  },
  {
    id: "kb-curriculum",
    category: "curriculum",
    title: "Semester-Wise Curriculum & Syllabus Structure",
    content:
      "All diploma programs follow a 6-semester (3-year) AICTE-aligned curriculum combining core engineering theory, practical laboratory hours, and industrial certifications. Semester 1-2 cover Engineering Mathematics, Applied Physics/Chemistry, and Engineering Drawing/Workshop; Semester 3-4 cover branch-core subjects and lab testbenches; Semester 5 covers specialized electives and mini-projects; Semester 6 features an industry co-op internship/apprenticeship and capstone project. Full semester-wise syllabus is available on the Curriculum page (#/curriculum).",
    keywords: ["curriculum", "syllabus", "semester", "subjects", "credits", "theory", "practical", "internship", "project"],
    source: "Curriculum Roadmap (#/curriculum)",
    isFaq: true
  },
  {
    id: "kb-admissions",
    category: "admissions",
    title: "Admission Procedure (4-Phase Process)",
    content:
      "Subharti Polytechnic admissions follow 4 transparent phases: Phase 01: Online Application & Digital Registration (via website Apply Now / #/register); Phase 02: Eligibility & Document Verification (10th/12th/ITI marksheets, TC/Migration, Aadhaar, 5 passport photos); Phase 03: Branch Counseling & Merit Scholarship Assessment; Phase 04: Fee Submission & Enrollment Confirmation. For official admission decisions or counseling, contact the Admissions Desk at +91 96390 10542 or submit an Admission Enquiry.",
    keywords: ["admission", "admissions", "apply", "enroll", "process", "steps", "documents", "counseling", "registration"],
    source: "Admissions Process (#/admissions)",
    isFaq: true
  },
  {
    id: "kb-eligibility",
    category: "eligibility",
    title: "Eligibility Requirements (Regular & Lateral Entry)",
    content:
      "1) 3-Year Regular Diploma (Semester 1 entry): Passed Class 10th (High School) with at least 35% aggregate marks and Science & Mathematics as per AICTE / BTE UP norms. 2) Direct 2nd Year Lateral Entry (Semester 3 entry, saving 1 year): Passed Class 12th PCM (Intermediate) with minimum 40% aggregate marks OR completed an approved 2-Year ITI Trade Certificate with minimum 50% aggregate marks. Exact eligibility can be checked using the Eligibility Evaluator on the Admissions page (#/admissions).",
    keywords: ["eligibility", "criteria", "10th", "12th", "pcm", "iti", "lateral entry", "percentage", "marks", "qualification"],
    source: "Eligibility Criteria (#/admissions)",
    isFaq: true
  },
  {
    id: "kb-fees",
    category: "fees",
    title: "Fee Structure & Hostel Charges",
    content:
      "Annual fee components vary by branch and admission track (Regular 3-Year vs Lateral Entry 2-Year) and are payable in 2 semester installments. Base semester tuition starts around ₹ 26,000–₹ 30,000 per semester plus laboratory, university examination, and development fees, with a one-time refundable caution deposit of ₹ 5,000. Optional hostel & food mess accommodations are available on an annual basis. Use the interactive Fee & Scholarship Calculator on the Fees & Aid page (#/fees-aid) for an exact branch-wise estimate, or verify final fee schedules with the college accounts office.",
    keywords: ["fee", "fees", "tuition", "hostel", "installment", "cost", "charges", "payment", "caution deposit"],
    source: "Fees & Aid (#/fees-aid)",
    isFaq: true
  },
  {
    id: "kb-scholarships",
    category: "scholarships",
    title: "Scholarships & Financial Concessions",
    content:
      "Subharti Polytechnic offers institutional merit tuition waivers based on qualifying examination marks: 25% tuition waiver for 70%+ marks, 50% tuition waiver for 80%+ marks, and President's 100% Tuition Gold Waiver for 90%+ marks. Special welfare concessions include Beti Bachao Beti Padhao Girl Student Concession (₹ 5,000/year) and Veer Parivar concession for wards of Armed Forces / Ex-Servicemen (₹ 8,000/year). Final scholarship eligibility is verified during document counseling.",
    keywords: ["scholarship", "scholarships", "waiver", "discount", "concession", "girl", "defense", "merit", "financial aid"],
    source: "Scholarships & Concessions (#/fees-aid)",
    isFaq: true
  },
  {
    id: "kb-faculty",
    category: "faculty",
    title: "Faculty & Academic Departments",
    content:
      "Subharti Polytechnic is led by experienced doctorate professors, HODs, and industry consultants across Mechanical, Computer Science, Electrical, Civil, and Electronics departments, including Dr. K.P. Raghavan (Dean & Professor of Mechanical Engineering), Dr. Sunita Deshpande (HOD CSE), Prof. Harishankar Dixit (HOD Electrical), Er. Amitav Ganguly (Chief Workshop Superintendent), Dr. Rajesh Chauhan (HOD Civil), and Er. Meenakshi Sundaram (Robotics Lab Lead). Full profiles are on the Faculty Profiles page (#/faculty-profiles).",
    keywords: ["faculty", "teachers", "professors", "hod", "dean", "mentors", "staff", "department"],
    source: "Faculty Profiles (#/faculty-profiles)",
    isFaq: false
  },
  {
    id: "kb-labs",
    category: "labs",
    title: "Engineering Laboratories & Workshops",
    content:
      "The campus houses 50+ specialized laboratories and industrial testbenches, including: AI & Cloud Computing Lab (60 workstations), Robotics & Automation Testing Bay (6-axis arms & CNC simulators), High-Voltage Power & Smart Grid Lab (Schneider Electric PLC-SCADA & EV systems), Structural & Material Testing Lab, and Embedded IoT & Drone Prototyping Lab.",
    keywords: ["lab", "labs", "laboratory", "laboratories", "workshop", "cnc", "robotics", "computer lab", "iot", "plc"],
    source: "Campus Infrastructure & Labs",
    isFaq: false
  },
  {
    id: "kb-facilities",
    category: "facilities",
    title: "Campus Facilities & 360° Tour",
    content:
      "Facilities include smart classrooms, Central University Digital Library (50,000+ books & IEEE e-journals with RFID checkout), Olympic-standard athletics arena (cricket, turf & courts), residential hostels with mess, university bus fleet (Delhi, Ghaziabad, Modinagar), and rapid transit connectivity (10 mins from Meerut South Namo Bharat RRTS station). Explore zones on the 360° Campus Tour (#/360-tour) and Life & Labs (#/life-labs).",
    keywords: ["facilities", "campus", "library", "hostel", "sports", "bus", "transport", "rrts", "360", "tour"],
    source: "Campus Facilities & 360° Tour",
    isFaq: false
  },
  {
    id: "kb-placements",
    category: "placements",
    title: "Placements & Corporate Recruiters",
    content:
      "Subharti Polytechnic reports strong campus placement outcomes across its 5 branches, with 120+ corporate recruiting partners, recent verified packages up to ₹ 7.2–7.8 LPA, and branch average packages between ₹ 4.0 and ₹ 4.8 LPA. Recruiters include TCS, Infosys, Wipro, HCL Tech, Tech Mahindra, Cognizant, Maruti Suzuki, Hero MotoCorp, Bajaj Auto, Mahindra, TVS Motor, L&T, Tata Projects, Shapoorji Pallonji, GMR Group, Havells, Polycab, Siemens, Schneider Electric, ABB, Samsung, Bosch, Dixon Technologies, and Bharat Electronics.",
    keywords: ["placement", "placements", "recruiters", "companies", "package", "salary", "job", "tcs", "infosys", "maruti", "l&t"],
    source: "Placements Showcase",
    isFaq: true
  },
  {
    id: "kb-training",
    category: "training",
    title: "Training & Placement (T&P) Cell Activities",
    content:
      "The centralized Training & Placement (T&P) Cell conducts aptitude training, resume workshops, mock technical interviews, industrial plant visits (such as Maruti Suzuki), and final-semester industrial apprenticeships/co-op internships to prepare diploma candidates for campus recruitment drives.",
    keywords: ["training", "t&p", "placement cell", "internship", "apprenticeship", "interview", "aptitude", "workshop"],
    source: "Training & Placement Cell",
    isFaq: false
  },
  {
    id: "kb-notices",
    category: "notices",
    title: "College Notices & Academic Announcements",
    content:
      "Official notices, examination schedules, admission circulars, and academic announcements are published in the Notice Board section (#notices) on the homepage and inside the CollegeOS Student Dashboard for logged-in students.",
    keywords: ["notice", "notices", "announcement", "circular", "exam", "schedule", "date", "timetable"],
    source: "Notice Board",
    isFaq: false
  },
  {
    id: "kb-events",
    category: "events",
    title: "TechnoVision Tech Fest & Student Clubs",
    content:
      "Campus life includes TechnoVision 2026 (annual state technical symposium featuring Autonomous RoboWars, 24-Hour Code-Jam, Drone Racing, and Model CAD Expo) and active student clubs such as CodeCrafters Society, RoboTech & Automation Wing, and SAE Collegiate Automotive Club. Details and meeting schedules are on Life & Labs (#/life-labs).",
    keywords: ["event", "events", "technovision", "fest", "club", "clubs", "hackathon", "robowars", "activities"],
    source: "Life & Labs (#/life-labs)",
    isFaq: false
  },
  {
    id: "kb-contact",
    category: "contact",
    title: "Official Contact Information & Campus Address",
    content:
      "Address: Subharti Polytechnic College, Subhartipuram, NH-58, Delhi-Haridwar Bypass Road, Meerut, UP 250005 (Opp. Subharti Hospital, Gate No. 1). Delhi & NCR Helpline: +91 96390 10542 / +91 96390 10541. National Landline: 0121-2439043 / 0121-2439052. Toll-Free: 1800-889-1111. Email: admissions@subharti.org / polytechnic@subharti.org. Admissions Desk Hours: Mon–Sat, 8:30 AM – 5:30 PM.",
    keywords: ["contact", "phone", "helpline", "number", "email", "address", "location", "office", "timing", "hours", "reach"],
    source: "Contact & Admissions Desk",
    isFaq: true
  },
  {
    id: "kb-faq",
    category: "faq",
    title: "Frequently Asked Questions (FAQs)",
    content:
      "Common FAQs: 1) Is Subharti Polytechnic AICTE approved? Yes, it is an AICTE-approved constituent polytechnic of Swami Vivekanand Subharti University, Meerut. 2) Can 12th PCM or ITI students join directly in 2nd year? Yes, via Direct 2nd Year Lateral Entry (Semester 3). 3) Is hostel facility available? Yes, residential hostels with mess are available on campus. 4) How can I get official admission help? Submit an Admission Enquiry in this chat or call +91 96390 10542.",
    keywords: ["faq", "question", "approved", "aicte", "hostel", "lateral", "help"],
    source: "Official FAQs",
    isFaq: true
  }
];

// Simple in-memory FAQ/verified response cache (zero cost, saves Gemini quota)
const RESPONSE_CACHE = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_CACHE_SIZE = 100;

export function getCachedAnswer(normalizedKey) {
  const entry = RESPONSE_CACHE.get(normalizedKey);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    RESPONSE_CACHE.delete(normalizedKey);
    return null;
  }
  return entry.value;
}

export function setCachedAnswer(normalizedKey, value) {
  if (RESPONSE_CACHE.size >= MAX_CACHE_SIZE) {
    const oldestKey = RESPONSE_CACHE.keys().next().value;
    if (oldestKey) RESPONSE_CACHE.delete(oldestKey);
  }
  RESPONSE_CACHE.set(normalizedKey, {
    value,
    expiresAt: Date.now() + CACHE_TTL_MS
  });
}

export function clearResponseCache() {
  RESPONSE_CACHE.clear();
}

/**
 * Detect user language preference: Hindi (Devanagari or explicit Hindi request), Hinglish, or English.
 */
export function detectLanguage(text = "") {
  if (/[\u0900-\u097F]/.test(text)) {
    return "hi";
  }
  if (/\b(in\s+simple\s+hindi|explain\s+in\s+hindi|in\s+hindi|hindi\s+mein|hindi\s+me)\b/i.test(text)) {
    return "hi";
  }
  const hinglishMarkers = /\b(kya|hai|kaise|kitna|kitni|milega|chahiye|batao|bataiye|bata|samjhao|samjhaiye|karna|hota|hoti|fees|kaha|kahan|kab|kaun|bhai|sir|madam|mera|meri|mere|mai|main|hu|hoon|abhi|mujhe|baare|aap|hum|krna|hoga|nahi|nhi|haan|ji|ke liye|mein|me|namaste)\b/i;
  if (hinglishMarkers.test(text)) {
    return "hinglish";
  }
  return "en";
}

const STOP_WORDS = new Set([
  "what", "is", "are", "the", "for", "and", "or", "in", "on", "at", "to", "of",
  "how", "can", "you", "your", "tell", "me", "about", "with", "from", "this",
  "that", "which", "who", "when", "where", "why", "does", "do", "will", "please",
  "kya", "hai", "hain", "aur", "ka", "ki", "ke", "ko", "se", "par", "mein",
  "college", "subharti", "polytechnic"
]);

function tokenize(str = "") {
  return str
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

/**
 * Load all active knowledge entries (DB entries + public Notices + Baseline).
 */
export async function loadActiveKnowledge() {
  let dbEntries = [];
  let publicNotices = [];

  if (mongoose.connection.readyState === 1) {
    try {
      const [kbDocs, noticeDocs] = await Promise.all([
        AiKnowledgeEntry.find({ isActive: true }).lean().limit(100),
        Notice.find({ isActive: true }).sort({ isPinned: -1, createdAt: -1 }).lean().limit(8)
      ]);

      dbEntries = kbDocs.map((d) => ({
        id: String(d._id),
        category: d.category,
        title: d.title,
        content: d.content,
        keywords: d.keywords || [],
        source: d.source || "Admin Knowledge Base",
        isFaq: Boolean(d.isFaq)
      }));

      publicNotices = noticeDocs.map((n) => ({
        id: `notice-${n._id}`,
        category: "notices",
        title: `Official Notice: ${n.title}`,
        content: `${n.title} (${n.category || "General"}): ${n.content || ""}`.trim(),
        keywords: ["notice", "announcement", (n.category || "").toLowerCase(), ...tokenize(n.title).slice(0, 5)],
        source: "CollegeOS Notice Board",
        isFaq: false
      }));
    } catch {
      // Fall back gracefully to baseline knowledge if DB query fails
    }
  }

  // Merge: DB entries override or supplement baseline by title
  const seenTitles = new Set(dbEntries.map((e) => e.title.toLowerCase()));
  const merged = [
    ...dbEntries,
    ...publicNotices,
    ...BASELINE_KNOWLEDGE.filter((b) => !seenTitles.has(b.title.toLowerCase()))
  ];

  return merged;
}

/**
 * Retrieve top-K relevant verified knowledge entries for a user query.
 */
export async function retrieveRelevantKnowledge(query, topK = 4) {
  const entries = await loadActiveKnowledge();
  const qLower = query.toLowerCase();
  const tokens = tokenize(query);

  // Map common Hindi/Hinglish terms to English retrieval terms
  const synonymMap = {
    fees: ["fee", "fees", "tuition", "hostel", "paisa", "kharcha", "shulk"],
    admissions: ["admission", "dakhila", "pravesh", "enroll", "apply", "form"],
    eligibility: ["eligibility", "yogyata", "marks", "percent", "10th", "12th", "iti", "lateral"],
    courses: ["course", "courses", "branch", "branches", "diploma", "trade", "cse", "mech", "civil"],
    placements: ["placement", "placements", "job", "naukri", "salary", "package", "company", "recruiter"],
    scholarships: ["scholarship", "scholarships", "chhatravritti", "waiver", "concession"],
    contact: ["contact", "phone", "number", "address", "pata", "call", "email", "office"],
    curriculum: ["syllabus", "curriculum", "subjects", "semester", "padhai"],
    labs: ["lab", "labs", "workshop", "practical"],
    facilities: ["hostel", "library", "bus", "transport", "campus", "facilities"]
  };

  const tokenSet = new Set(tokens);
  const expandedTokens = new Set(tokens);
  for (const [cat, words] of Object.entries(synonymMap)) {
    if (words.some((w) => (w.includes(" ") ? qLower.includes(w) : tokenSet.has(w)))) {
      expandedTokens.add(cat);
      words.forEach((w) => expandedTokens.add(w));
    }
  }

  const scored = entries.map((entry) => {
    let score = 0;
    const titleLower = entry.title.toLowerCase();
    const contentLower = entry.content.toLowerCase();
    const kwSet = new Set((entry.keywords || []).map((k) => k.toLowerCase()));

    for (const tok of expandedTokens) {
      if (kwSet.has(tok)) score += 4;
      if (entry.category === tok) score += 5;
      const wb = new RegExp(`\\b${tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
      if (wb.test(titleLower)) score += 3;
      if (wb.test(contentLower)) score += 1.5;
    }

    if (entry.isFaq && score > 0) score += 0.5;
    return { entry, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const relevant = scored.filter((s) => s.score >= 4).slice(0, topK);

  return relevant.map((r) => ({
    ...r.entry,
    score: r.score
  }));
}

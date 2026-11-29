import mongoose from "mongoose";
import StudentProfile from "../../models/StudentProfile.js";

const PERSONAL_RECORD_PATTERNS = [
  /\b(my|meri|mera|mere)\s+(attendance|marks|result|results|fees|fee|timetable|schedule|profile|branch|semester|roll|backlogs?)\b/i,
  /\b(attendance|marks|result|results|fee\s+due|timetable|student\s+record)\b.*\b(student|roll|enrollment|id)\b/i,
  /\bother\s+student/i
];

export function isPersonalStudentQuery(text = "") {
  return PERSONAL_RECORD_PATTERNS.some((re) => re.test(text));
}

/**
 * Handles student-specific queries strictly on our backend using verified req.user.
 * Private student records are NEVER sent to Gemini.
 */
export async function handleAuthenticatedStudentQuery(user, question, language = "en") {
  if (!user || user.role !== "student") {
    return null;
  }

  let profile = null;
  if (mongoose.connection.readyState === 1) {
    try {
      profile = await StudentProfile.findOne({ user: user._id })
        .select("branch semester section batchYear admissionType")
        .lean();
    } catch {
      profile = null;
    }
  }

  const branch = profile?.branch || user.branch || "Diploma Engineering";
  const semester = profile?.semester ? `Semester ${profile.semester}` : "current semester";
  const section = profile?.section ? `Section ${profile.section}` : "";

  const q = question.toLowerCase();
  let targetTab = "#/dashboard";
  let topicLabel = "CollegeOS Student Dashboard";

  if (q.includes("attendance")) {
    targetTab = "#/dashboard/attendance";
    topicLabel = "Attendance";
  } else if (q.includes("timetable") || q.includes("schedule") || q.includes("class")) {
    targetTab = "#/dashboard/timetable";
    topicLabel = "Timetable";
  } else if (q.includes("fee")) {
    targetTab = "#/dashboard/fees";
    topicLabel = "Fee Ledger";
  } else if (q.includes("mark") || q.includes("result") || q.includes("exam")) {
    targetTab = "#/dashboard/results";
    topicLabel = "Exams & Results";
  } else if (q.includes("profile")) {
    targetTab = "#/profile";
    topicLabel = "My Profile";
  }

  if (language === "hi") {
    return (
      `नमस्ते ${user.fullName}, आपका सत्यापित छात्र खाता (${branch}, ${semester}${section ? `, ${section}` : ""}) सक्रिय है। ` +
      `आप अपने व्यक्तिगत ${topicLabel} विवरण सुरक्षित रूप से CollegeOS डैशबोर्ड (${targetTab}) में देख सकते हैं। ` +
      `गोपनीयता के कारण निजी छात्र रिकॉर्ड बाहरी AI सेवा को नहीं भेजे जाते।`
    );
  }

  if (language === "hinglish") {
    return (
      `Namaste ${user.fullName}, aapka verified student account (${branch}, ${semester}${section ? `, ${section}` : ""}) active hai. ` +
      `Aap apna personal ${topicLabel} record CollegeOS Dashboard (${targetTab}) mein dekh sakte hain. ` +
      `Privacy ke liye aapka private data external AI ko nahi bheja jata.`
    );
  }

  return (
    `Hello ${user.fullName}, your verified student account (${branch}, ${semester}${section ? `, ${section}` : ""}) is active. ` +
    `You can view your personal ${topicLabel} records securely in the CollegeOS Student Dashboard (${targetTab}). ` +
    `For privacy, personal academic records are never sent to external AI services.`
  );
}

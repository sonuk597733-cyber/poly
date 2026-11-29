import { useEffect, useRef, useState } from "react";
import {
  MessageSquare,
  X,
  Send,
  RotateCcw,
  ThumbsUp,
  ThumbsDown,
  PhoneCall,
  FileCheck,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowLeft
} from "lucide-react";
import { aiApi } from "../../services/aiApi";
import { authApi } from "../../services/authApi";
import { assetUrl } from "../../utils/assetUrl";
import "./SubhartiAiWidget.css";

const WELCOME_MSG = {
  id: "welcome",
  role: "assistant",
  text: "Namaste! 😊 Main Subharti AI hoon. Kaise hain aap? Aaj main aapki kis tarah madad kar sakta hoon?",
  time: "",
  sources: [],
  provider: "welcome",
  needsEscalation: false
};

function renderInlineFormatting(line, keyPrefix) {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={`${keyPrefix}-b-${idx}`}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return <code key={`${keyPrefix}-c-${idx}`} className="ai-inline-code">{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

function AiFormattedText({ text }) {
  const segments = String(text || "").split(/(```[\s\S]*?```)/g);
  return (
    <div className="ai-rich-text">
      {segments.map((seg, sIdx) => {
        if (seg.startsWith("```") && seg.endsWith("```")) {
          const inner = seg.slice(3, -3);
          const firstNewline = inner.indexOf("\n");
          const lang = firstNewline > -1 ? inner.slice(0, firstNewline).trim() : "";
          const code = firstNewline > -1 ? inner.slice(firstNewline + 1) : inner;
          return (
            <div key={`code-${sIdx}`} className="ai-code-block">
              <div className="ai-code-header">
                <span>{lang || "code"}</span>
                <button
                  type="button"
                  className="ai-code-copy"
                  onClick={() => navigator.clipboard?.writeText(code)}
                >
                  Copy
                </button>
              </div>
              <pre className="ai-code-pre"><code>{code}</code></pre>
            </div>
          );
        }

        const lines = seg.split("\n");
        return (
          <span key={`txt-${sIdx}`}>
            {lines.map((line, lIdx) => (
              <span key={`ln-${sIdx}-${lIdx}`} className="ai-text-line">
                {renderInlineFormatting(line, `${sIdx}-${lIdx}`)}
                {lIdx < lines.length - 1 && <br />}
              </span>
            ))}
          </span>
        );
      })}
    </div>
  );
}

const QUICK_ACTIONS = [
  { label: "Explore Diploma Courses", query: "What diploma courses and branches are offered at Subharti Polytechnic?" },
  { label: "Admission Enquiry", type: "enquiry" },
  { label: "Fees and Scholarships", query: "What is the fee structure and what scholarships are available?" },
  { label: "College Facilities", query: "Tell me about the laboratories, library, hostel, and campus facilities." },
  { label: "Placement Information", query: "How are the placements and which companies recruit from Subharti Polytechnic?" },
  { label: "Contact College", query: "What is the official contact number, email, and campus address?" }
];

const ENQUIRY_BRANCHES = [
  "Computer Science & Engineering",
  "Mechanical Engineering",
  "Electrical Engineering",
  "Civil Engineering",
  "Electronics & Communication Engineering",
  "Direct 2nd Year Lateral Entry",
  "Undecided / General Counseling"
];

function formatTime(date = new Date()) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function SubhartiAiWidget() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState("chat"); // "chat" | "enquiry"
  const [messages, setMessages] = useState([WELCOME_MSG]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [lastFailedText, setLastFailedText] = useState("");
  const [currentUser, setCurrentUser] = useState(() => authApi.getCurrentUser());

  // Admission Enquiry State
  const [enquiry, setEnquiry] = useState({
    studentName: "",
    phone: "",
    branch: ENQUIRY_BRANCHES[0],
    session: "2026-27",
    question: "",
    consentGiven: false
  });
  const [enquiryBusy, setEnquiryBusy] = useState(false);
  const [enquiryError, setEnquiryError] = useState("");
  const [enquirySuccess, setEnquirySuccess] = useState("");

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const syncUser = (e) => {
      const nextUser = e?.detail !== undefined ? e.detail : authApi.getCurrentUser();
      setCurrentUser((prev) => {
        const prevId = prev?._id || prev?.id || null;
        const nextId = nextUser?._id || nextUser?.id || null;
        if (prevId !== nextId) {
          setMessages([WELCOME_MSG]);
          setErrorMsg("");
          setLastFailedText("");
        }
        return nextUser;
      });
    };
    window.addEventListener("collegeos:auth", syncUser);
    window.addEventListener("storage", syncUser);
    return () => {
      window.removeEventListener("collegeos:auth", syncUser);
      window.removeEventListener("storage", syncUser);
    };
  }, []);

  useEffect(() => {
    if (open && view === "chat") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      inputRef.current?.focus();
    }
  }, [open, messages, loading, view]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && open) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const sendQuery = async (rawText) => {
    const text = rawText.trim();
    if (!text || loading) return;

    setErrorMsg("");
    setLastFailedText("");

    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
      time: formatTime()
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const history = nextMessages
        .filter((m) => m.id !== "welcome")
        .slice(-8)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await aiApi.sendMessage({ message: text, history });

      const aiMsg = {
        id: res.logId || `a-${Date.now()}`,
        logId: res.logId || null,
        role: "assistant",
        text: res.reply,
        time: formatTime(),
        provider: res.provider || "knowledge_fallback",
        sources: Array.isArray(res.sources) ? res.sources : [],
        needsEscalation: Boolean(res.needsEscalation),
        feedback: null
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      setLastFailedText(text);
      setErrorMsg(err?.message || "Unable to connect to Subharti AI right now. Please try again or call +91 96390 10542.");
    } finally {
      setLoading(false);
    }
  };

  const handleFeedback = async (msgId, logId, value) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, feedback: value } : m))
    );
    if (!logId) return;
    try {
      await aiApi.sendFeedback({ logId, feedback: value });
    } catch {
      // Non-blocking
    }
  };

  const handleClear = () => {
    setMessages([WELCOME_MSG]);
    setErrorMsg("");
    setLastFailedText("");
    setView("chat");
  };

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    setEnquiryError("");
    setEnquirySuccess("");

    const cleanPhone = enquiry.phone.replace(/\D/g, "").slice(-10);
    if (enquiry.studentName.trim().length < 2) {
      setEnquiryError("Please enter your full name.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setEnquiryError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (!enquiry.consentGiven) {
      setEnquiryError("Please tick the consent box to submit your enquiry.");
      return;
    }

    setEnquiryBusy(true);
    try {
      const res = await aiApi.submitEnquiry({
        studentName: enquiry.studentName.trim(),
        phone: cleanPhone,
        branch: enquiry.branch,
        session: enquiry.session,
        question: enquiry.question.trim(),
        consentGiven: true,
        source: "ai_assistant"
      });
      setEnquirySuccess(res.message || "Enquiry submitted successfully!");
      setEnquiry({
        studentName: "",
        phone: "",
        branch: ENQUIRY_BRANCHES[0],
        session: "2026-27",
        question: "",
        consentGiven: false
      });
    } catch (err) {
      setEnquiryError(err?.message || "Could not submit enquiry. Please call +91 96390 10542.");
    } finally {
      setEnquiryBusy(false);
    }
  };

  return (
    <div className="subharti-ai-root">
      {!open && (
        <button
          type="button"
          className="ai-launcher-btn"
          onClick={() => setOpen(true)}
          aria-label="Open Subharti AI Assistant"
        >
          <span className="ai-launcher-icon">
            <MessageSquare size={20} />
          </span>
          <span className="ai-launcher-label">Ask Subharti AI</span>
        </button>
      )}

      {open && (
        <section
          className="ai-chat-panel"
          role="dialog"
          aria-label="Subharti AI Assistant"
        >
          {/* Header */}
          <header className="ai-panel-header">
            <div className="ai-header-brand">
              <img
                src={assetUrl("/svsu-seal-official.png")}
                alt="Subharti Polytechnic"
                className="ai-header-logo"
              />
              <div>
                <div className="ai-header-title-row">
                  <strong className="ai-header-title">Subharti AI</strong>
                  <span className="ai-official-badge">Official</span>
                  {currentUser?.role === "student" && (
                    <span className="ai-student-badge">Student</span>
                  )}
                </div>
                <span className="ai-header-sub">English • हिंदी • Hinglish</span>
              </div>
            </div>

            <div className="ai-header-actions">
              {view === "chat" && (
                <button
                  type="button"
                  className="ai-icon-btn"
                  onClick={handleClear}
                  title="Clear conversation"
                  aria-label="Clear conversation"
                >
                  <RotateCcw size={15} />
                </button>
              )}
              <button
                type="button"
                className="ai-icon-btn"
                onClick={() => setOpen(false)}
                title="Close Subharti AI"
                aria-label="Close Subharti AI"
              >
                <X size={17} />
              </button>
            </div>
          </header>

          {/* Body: Chat or Inline Admission Enquiry */}
          {view === "enquiry" ? (
            <div className="ai-enquiry-body">
              <button
                type="button"
                className="ai-back-btn"
                onClick={() => {
                  setView("chat");
                  setEnquiryError("");
                  setEnquirySuccess("");
                }}
              >
                <ArrowLeft size={14} />
                <span>Back to Chat</span>
              </button>

              <h3 className="ai-enquiry-heading">Admission Enquiry</h3>
              <p className="ai-enquiry-sub">
                Submit your details and our Subharti Polytechnic Admissions Desk will contact you.
              </p>

              {enquirySuccess ? (
                <div className="ai-enquiry-success">
                  <CheckCircle2 size={32} className="text-emerald" />
                  <p>{enquirySuccess}</p>
                  <button
                    type="button"
                    className="ai-primary-btn"
                    onClick={() => {
                      setEnquirySuccess("");
                      setView("chat");
                    }}
                  >
                    Return to Subharti AI
                  </button>
                </div>
              ) : (
                <form className="ai-enquiry-form" onSubmit={handleEnquirySubmit}>
                  <label className="ai-field">
                    <span>Student Name *</span>
                    <input
                      type="text"
                      required
                      placeholder="Full Name"
                      value={enquiry.studentName}
                      onChange={(e) => setEnquiry({ ...enquiry, studentName: e.target.value })}
                    />
                  </label>

                  <label className="ai-field">
                    <span>Mobile Number *</span>
                    <input
                      type="tel"
                      required
                      placeholder="10-digit mobile number"
                      value={enquiry.phone}
                      onChange={(e) => setEnquiry({ ...enquiry, phone: e.target.value })}
                    />
                  </label>

                  <label className="ai-field">
                    <span>Interested Branch *</span>
                    <select
                      value={enquiry.branch}
                      onChange={(e) => setEnquiry({ ...enquiry, branch: e.target.value })}
                    >
                      {ENQUIRY_BRANCHES.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </label>

                  <label className="ai-field">
                    <span>Admission Session</span>
                    <input
                      type="text"
                      value={enquiry.session}
                      onChange={(e) => setEnquiry({ ...enquiry, session: e.target.value })}
                    />
                  </label>

                  <label className="ai-field">
                    <span>Question / Enquiry</span>
                    <textarea
                      rows={2}
                      placeholder="Ask about fees, eligibility, lateral entry, or hostel..."
                      value={enquiry.question}
                      onChange={(e) => setEnquiry({ ...enquiry, question: e.target.value })}
                    />
                  </label>

                  <label className="ai-consent-row">
                    <input
                      type="checkbox"
                      checked={enquiry.consentGiven}
                      onChange={(e) => setEnquiry({ ...enquiry, consentGiven: e.target.checked })}
                    />
                    <span>I consent to Subharti Polytechnic contacting me regarding this admission enquiry.</span>
                  </label>

                  {enquiryError && <div className="ai-form-error">{enquiryError}</div>}

                  <button type="submit" className="ai-primary-btn" disabled={enquiryBusy}>
                    {enquiryBusy ? <Loader2 size={15} className="ai-spin" /> : <FileCheck size={15} />}
                    <span>{enquiryBusy ? "Submitting..." : "Submit Enquiry"}</span>
                  </button>
                </form>
              )}
            </div>
          ) : (
            <>
              <div className="ai-messages-area">
                {messages.map((m) => (
                  <div key={m.id} className={`ai-msg-row ${m.role}`}>
                    <div className={`ai-bubble ${m.role}`}>
                      <div className="ai-bubble-text">
                        {m.role === "assistant" ? <AiFormattedText text={m.text} /> : m.text}
                      </div>

                      {m.role === "assistant" &&
                        (m.provider === "knowledge_fallback" || m.provider === "quota_fallback") && (
                          <div className="ai-fallback-note">
                            {m.provider === "quota_fallback" ? "Quota Fallback Mode" : "Offline / Verified Fallback"}
                          </div>
                        )}

                      {m.role === "assistant" && m.sources?.length > 0 && (
                        <div className="ai-sources-row">
                          {m.sources.map((s) => (
                            <span key={s} className="ai-source-chip">
                              <Sparkles size={10} /> {s}
                            </span>
                          ))}
                        </div>
                      )}

                      {m.role === "assistant" && m.needsEscalation && (
                        <div className="ai-escalation-box">
                          <a href="tel:+919639010542" className="ai-esc-btn">
                            <PhoneCall size={12} /> Call Admissions
                          </a>
                          <button
                            type="button"
                            className="ai-esc-btn primary"
                            onClick={() => setView("enquiry")}
                          >
                            <FileCheck size={12} /> Admission Enquiry
                          </button>
                        </div>
                      )}

                      <div className="ai-bubble-meta">
                        {m.time && <span className="ai-time">{m.time}</span>}
                        {m.role === "assistant" && m.id !== "welcome" && (
                          <span className="ai-feedback-btns">
                            <button
                              type="button"
                              className={`ai-fb-btn ${m.feedback === "up" ? "active" : ""}`}
                              onClick={() => handleFeedback(m.id, m.logId, "up")}
                              aria-label="Helpful"
                              title="Helpful"
                            >
                              <ThumbsUp size={12} />
                            </button>
                            <button
                              type="button"
                              className={`ai-fb-btn ${m.feedback === "down" ? "active" : ""}`}
                              onClick={() => handleFeedback(m.id, m.logId, "down")}
                              aria-label="Not helpful"
                              title="Not helpful"
                            >
                              <ThumbsDown size={12} />
                            </button>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className="ai-msg-row assistant">
                    <div className="ai-bubble assistant ai-typing-bubble">
                      <span className="ai-dot" />
                      <span className="ai-dot" />
                      <span className="ai-dot" />
                    </div>
                  </div>
                )}

                {errorMsg && (
                  <div className="ai-error-banner">
                    <AlertCircle size={15} />
                    <span>{errorMsg}</span>
                    {lastFailedText && (
                      <button
                        type="button"
                        className="ai-retry-btn"
                        onClick={() => sendQuery(lastFailedText)}
                      >
                        Retry
                      </button>
                    )}
                  </div>
                )}

                {messages.length <= 2 && !loading && (
                  <div className="ai-quick-actions">
                    {QUICK_ACTIONS.map((qa) => (
                      <button
                        key={qa.label}
                        type="button"
                        className="ai-quick-chip"
                        onClick={() =>
                          qa.type === "enquiry" ? setView("enquiry") : sendQuery(qa.query)
                        }
                      >
                        {qa.label}
                      </button>
                    ))}
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input Bar */}
              <form
                className="ai-input-bar"
                onSubmit={(e) => {
                  e.preventDefault();
                  sendQuery(input);
                }}
              >
                <input
                  ref={inputRef}
                  type="text"
                  className="ai-input-field"
                  placeholder="Ask about courses, fees, admissions..."
                  maxLength={500}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={loading}
                />
                <button
                  type="submit"
                  className="ai-send-btn"
                  disabled={loading || !input.trim()}
                  aria-label="Send message"
                >
                  <Send size={16} />
                </button>
              </form>
            </>
          )}
        </section>
      )}
    </div>
  );
}

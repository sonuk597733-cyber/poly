import { useEffect, useState } from "react";
import {
  Bot,
  Database,
  MessageSquare,
  Plus,
  RefreshCw,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertTriangle,
  ThumbsUp,
  ThumbsDown,
  PhoneCall
} from "lucide-react";
import { aiApi } from "../../services/aiApi";

const CATEGORIES = [
  "overview",
  "courses",
  "curriculum",
  "admissions",
  "eligibility",
  "fees",
  "scholarships",
  "faculty",
  "labs",
  "facilities",
  "placements",
  "training",
  "notices",
  "events",
  "contact",
  "faq"
];

export default function AdminAiManager({ showToast }) {
  const [subTab, setSubTab] = useState("knowledge"); // knowledge | enquiries | logs
  const [stats, setStats] = useState(null);
  const [entries, setEntries] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [logs, setLogs] = useState([]);
  const [logFilter, setLogFilter] = useState("all"); // all | unanswered | down
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    category: "faq",
    title: "",
    content: "",
    keywords: "",
    source: "Admin Knowledge Base",
    isFaq: false,
    isActive: true
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [sRes, kRes, eRes, lRes] = await Promise.all([
        aiApi.getAdminStats(),
        aiApi.getAdminKnowledge(),
        aiApi.getAdminEnquiries(),
        aiApi.getAdminLogs(
          logFilter === "unanswered"
            ? "?unanswered=true"
            : logFilter === "down"
            ? "?feedback=down"
            : ""
        )
      ]);
      setStats(sRes.stats);
      setEntries(kRes.entries || []);
      setEnquiries(eRes.enquiries || []);
      setLogs(lRes.logs || []);
    } catch (err) {
      showToast?.("error", err?.message || "Failed to load Subharti AI management data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [logFilter]);

  const handleSeed = async () => {
    try {
      const res = await aiApi.seedKnowledge();
      showToast?.("success", res.message || "Baseline knowledge seeded.");
      loadAll();
    } catch (err) {
      showToast?.("error", err?.message || "Seed failed.");
    }
  };

  const handleSaveEntry = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await aiApi.updateKnowledge(editingId, form);
        showToast?.("success", "Knowledge entry updated.");
      } else {
        await aiApi.createKnowledge(form);
        showToast?.("success", "Knowledge entry created.");
      }
      setFormOpen(false);
      setEditingId(null);
      setForm({
        category: "faq",
        title: "",
        content: "",
        keywords: "",
        source: "Admin Knowledge Base",
        isFaq: false,
        isActive: true
      });
      loadAll();
    } catch (err) {
      showToast?.("error", err?.message || "Failed to save knowledge entry.");
    }
  };

  const handleToggleActive = async (entry) => {
    try {
      await aiApi.updateKnowledge(entry._id, { isActive: !entry.isActive });
      showToast?.("success", `Entry ${!entry.isActive ? "enabled" : "disabled"}.`);
      loadAll();
    } catch (err) {
      showToast?.("error", err?.message || "Update failed.");
    }
  };

  const handleDelete = async (entry) => {
    if (!window.confirm(`Delete "${entry.title}"? This action cannot be undone.`)) return;
    try {
      await aiApi.deleteKnowledge(entry._id);
      showToast?.("success", "Knowledge entry deleted.");
      loadAll();
    } catch (err) {
      showToast?.("error", err?.message || "Delete failed.");
    }
  };

  const handleEnquiryStatus = async (id, status) => {
    try {
      await aiApi.updateAdminEnquiry(id, { status });
      showToast?.("success", `Enquiry marked as ${status}.`);
      loadAll();
    } catch (err) {
      showToast?.("error", err?.message || "Failed to update enquiry.");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h2 style={{ margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
            <Bot size={22} /> Subharti AI Assistant &amp; Enquiries
          </h2>
          <p style={{ margin: "4px 0 0", opacity: 0.75, fontSize: "13px" }}>
            Manage verified college knowledge, FAQs, admission enquiries, unanswered questions, and usage stats.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button type="button" className="btn-secondary-glass" onClick={handleSeed}>
            <Database size={14} /> Seed Baseline Knowledge
          </button>
          <button
            type="button"
            className="btn-primary-royal"
            onClick={() => {
              setEditingId(null);
              setFormOpen(true);
            }}
          >
            <Plus size={14} /> Add Knowledge Entry
          </button>
        </div>
      </div>

      {/* Usage Stats Grid */}
      {stats && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "12px" }}>
          <div className="dashboard-card" style={{ padding: "14px" }}>
            <div style={{ fontSize: "12px", opacity: 0.7 }}>Total AI Queries</div>
            <strong style={{ fontSize: "22px" }}>{stats.totalQueries}</strong>
          </div>
          <div className="dashboard-card" style={{ padding: "14px" }}>
            <div style={{ fontSize: "12px", opacity: 0.7 }}>Unanswered Questions</div>
            <strong style={{ fontSize: "22px", color: "#d97706" }}>{stats.unansweredCount}</strong>
          </div>
          <div className="dashboard-card" style={{ padding: "14px" }}>
            <div style={{ fontSize: "12px", opacity: 0.7 }}>Feedback (Up / Down)</div>
            <strong style={{ fontSize: "22px" }}>
              {stats.feedback?.up || 0} / {stats.feedback?.down || 0}
            </strong>
          </div>
          <div className="dashboard-card" style={{ padding: "14px" }}>
            <div style={{ fontSize: "12px", opacity: 0.7 }}>Admission Enquiries</div>
            <strong style={{ fontSize: "22px", color: "#0e9f6e" }}>{stats.totalEnquiries}</strong>
          </div>
          <div className="dashboard-card" style={{ padding: "14px" }}>
            <div style={{ fontSize: "12px", opacity: 0.7 }}>Gemini Provider</div>
            <strong style={{ fontSize: "14px" }}>
              {stats.gemini?.configured ? `Active (${stats.gemini.model})` : "Knowledge Fallback Mode"}
            </strong>
          </div>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        {[
          ["knowledge", `Knowledge & FAQs (${entries.length})`],
          ["enquiries", `Admission Enquiries (${enquiries.length})`],
          ["logs", `Query Logs & Feedback (${logs.length})`]
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            className={subTab === k ? "btn-primary-royal" : "btn-secondary-glass"}
            onClick={() => setSubTab(k)}
          >
            {label}
          </button>
        ))}
        <button type="button" className="btn-secondary-glass" onClick={loadAll} title="Refresh">
          <RefreshCw size={14} />
        </button>
      </div>

      {/* Add / Edit Knowledge Form */}
      {formOpen && (
        <form className="dashboard-card" style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "10px" }} onSubmit={handleSaveEntry}>
          <h3 style={{ margin: 0 }}>{editingId ? "Edit Knowledge Entry" : "New Knowledge Entry"}</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "10px" }}>
            <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px" }}>
              Category
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px" }}>
              Title *
              <input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px" }}>
              Source Label
              <input type="text" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px" }}>
              Keywords (comma-separated)
              <input type="text" value={form.keywords} onChange={(e) => setForm({ ...form, keywords: e.target.value })} placeholder="fees, scholarship, hostel" />
            </label>
          </div>
          <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px" }}>
            Verified Content *
            <textarea rows={4} required value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
          </label>
          <div style={{ display: "flex", gap: "16px", alignItems: "center", fontSize: "13px" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <input type="checkbox" checked={form.isFaq} onChange={(e) => setForm({ ...form, isFaq: e.target.checked })} />
              Mark as FAQ
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
              Active
            </label>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button type="submit" className="btn-primary-royal">Save Entry</button>
            <button type="button" className="btn-secondary-glass" onClick={() => setFormOpen(false)}>Cancel</button>
          </div>
        </form>
      )}

      {loading && <p style={{ opacity: 0.7 }}>Loading...</p>}

      {/* Tab 1: Knowledge Entries */}
      {!loading && subTab === "knowledge" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {entries.length === 0 ? (
            <div className="dashboard-card" style={{ padding: "20px" }}>
              No custom knowledge entries in MongoDB yet. Subharti AI is currently using the 16 verified baseline entries. Click <strong>Seed Baseline Knowledge</strong> to load them into MongoDB for editing.
            </div>
          ) : (
            entries.map((entry) => (
              <div key={entry._id} className="dashboard-card" style={{ padding: "14px", display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: "240px" }}>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "4px" }}>
                    <span style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", padding: "2px 8px", borderRadius: "9999px", background: "rgba(37,99,235,0.12)", color: "#2563eb" }}>
                      {entry.category}
                    </span>
                    {entry.isFaq && (
                      <span style={{ fontSize: "11px", fontWeight: 700, padding: "2px 8px", borderRadius: "9999px", background: "rgba(14,159,110,0.12)", color: "#0e9f6e" }}>
                        FAQ
                      </span>
                    )}
                    <span style={{ fontSize: "11px", opacity: 0.7 }}>{entry.isActive ? "Active" : "Disabled"}</span>
                  </div>
                  <strong style={{ fontSize: "15px" }}>{entry.title}</strong>
                  <p style={{ margin: "6px 0 0", fontSize: "13px", opacity: 0.85 }}>{entry.content}</p>
                </div>
                <div style={{ display: "flex", gap: "6px", alignItems: "flex-start" }}>
                  <button
                    type="button"
                    className="btn-secondary-glass"
                    onClick={() => handleToggleActive(entry)}
                  >
                    {entry.isActive ? "Disable" : "Enable"}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary-glass"
                    onClick={() => {
                      setEditingId(entry._id);
                      setForm({
                        category: entry.category,
                        title: entry.title,
                        content: entry.content,
                        keywords: (entry.keywords || []).join(", "),
                        source: entry.source || "",
                        isFaq: Boolean(entry.isFaq),
                        isActive: Boolean(entry.isActive)
                      });
                      setFormOpen(true);
                    }}
                  >
                    <Edit3 size={14} />
                  </button>
                  <button type="button" className="btn-secondary-glass" onClick={() => handleDelete(entry)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Admission Enquiries */}
      {!loading && subTab === "enquiries" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {enquiries.length === 0 ? (
            <div className="dashboard-card" style={{ padding: "20px" }}>No admission enquiries submitted yet.</div>
          ) : (
            enquiries.map((eq) => (
              <div key={eq._id} className="dashboard-card" style={{ padding: "14px", display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
                <div>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <strong>{eq.studentName}</strong>
                    <span style={{ fontSize: "12px", opacity: 0.75 }}><PhoneCall size={12} /> {eq.phone}</span>
                    <span style={{ fontSize: "11px", padding: "2px 8px", borderRadius: "9999px", background: "rgba(14,159,110,0.12)", color: "#0e9f6e" }}>
                      {eq.status}
                    </span>
                  </div>
                  <div style={{ fontSize: "12.5px", marginTop: "4px", opacity: 0.85 }}>
                    Branch: <strong>{eq.branch}</strong> • Session: {eq.session}
                  </div>
                  {eq.question && <p style={{ margin: "6px 0 0", fontSize: "13px" }}>{eq.question}</p>}
                </div>
                <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                  <select
                    value={eq.status}
                    onChange={(e) => handleEnquiryStatus(eq._id, e.target.value)}
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Query Logs & Feedback */}
      {!loading && subTab === "logs" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <div style={{ display: "flex", gap: "8px" }}>
            {[
              ["all", "All Queries"],
              ["unanswered", "Unanswered Only"],
              ["down", "Negative Feedback"]
            ].map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={logFilter === k ? "btn-primary-royal" : "btn-secondary-glass"}
                onClick={() => setLogFilter(k)}
              >
                {label}
              </button>
            ))}
          </div>

          {logs.length === 0 ? (
            <div className="dashboard-card" style={{ padding: "20px" }}>No query logs matching this filter.</div>
          ) : (
            logs.map((lg) => (
              <div key={lg._id} className="dashboard-card" style={{ padding: "12px 14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11.5px", opacity: 0.75, marginBottom: "4px" }}>
                  <span>Role: {lg.userRole} • Lang: {lg.language} • Provider: {lg.provider}</span>
                  <span>
                    {lg.unanswered ? <AlertTriangle size={12} /> : <CheckCircle2 size={12} />}
                    {" "}
                    {lg.feedback === "up" && <ThumbsUp size={12} />}
                    {lg.feedback === "down" && <ThumbsDown size={12} />}
                  </span>
                </div>
                <div style={{ fontSize: "13.5px", fontWeight: 700 }}><MessageSquare size={13} /> {lg.question}</div>
                {lg.answerPreview && <p style={{ margin: "6px 0 0", fontSize: "12.5px", opacity: 0.85 }}>{lg.answerPreview}</p>}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

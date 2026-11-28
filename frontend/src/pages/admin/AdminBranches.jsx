import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Layers, Plus, Search, Edit3, Trash2, Power, PowerOff,
  Loader2, RefreshCw, Users, CheckCircle2, XCircle, X
} from "lucide-react";
import { authApi } from "../../services/authApi";
import { ConfirmDialog, useToast, SkeletonTable } from "../../components/ui";
import "./AdminDashboard.css";

const EMPTY_FORM = {
  code: "",
  name: "",
  seats: 60,
  semesters: "1 through 6",
  hodName: "",
  accreditationStatus: "Active & Accredited",
  isEnabled: true
};

export default function AdminBranches({ currentUser }) {
  const toast = useToast();
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Confirm delete state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const canManage = currentUser?.role === "admin" || currentUser?.role === "principal";

  const loadBranches = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authApi.getBranches();
      setBranches(res?.branches || []);
    } catch (err) {
      toast.error(err.message || "Failed to load branches.");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadBranches();
  }, [loadBranches]);

  const filteredBranches = useMemo(() => {
    return branches.filter((b) => {
      if (statusFilter === "active" && !b.isEnabled) return false;
      if (statusFilter === "disabled" && b.isEnabled) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          (b.code || "").toLowerCase().includes(q) ||
          (b.name || "").toLowerCase().includes(q) ||
          (b.hodName || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [branches, search, statusFilter]);

  const openCreateModal = () => {
    setEditingBranch(null);
    setFormData(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (branch) => {
    setEditingBranch(branch);
    setFormData({
      code: branch.code || "",
      name: branch.name || "",
      seats: branch.seats || 60,
      semesters: branch.semesters || "1 through 6",
      hodName: branch.hodName || "",
      accreditationStatus: branch.accreditationStatus || "Active & Accredited",
      isEnabled: branch.isEnabled !== false
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const cleanCode = formData.code.trim().toUpperCase();
    const cleanName = formData.name.trim();
    const seatsNum = Number(formData.seats);

    if (!editingBranch && (cleanCode.length < 2 || cleanCode.length > 12)) {
      toast.warning("Branch code must be 2 to 12 characters.");
      return;
    }
    if (cleanName.length < 3) {
      toast.warning("Department name must be at least 3 characters.");
      return;
    }
    if (!Number.isFinite(seatsNum) || seatsNum < 1 || seatsNum > 1000) {
      toast.warning("Approved intake seats must be between 1 and 1000.");
      return;
    }

    setSaving(true);
    try {
      if (editingBranch) {
        await authApi.updateBranch(editingBranch.id || editingBranch._id, {
          name: cleanName,
          seats: seatsNum,
          semesters: formData.semesters.trim(),
          hodName: formData.hodName.trim(),
          accreditationStatus: formData.accreditationStatus.trim(),
          isEnabled: formData.isEnabled
        });
        toast.success(`Branch ${editingBranch.code} updated.`);
      } else {
        await authApi.createBranch({
          ...formData,
          code: cleanCode,
          name: cleanName,
          seats: seatsNum
        });
        toast.success(`Branch ${cleanCode} created.`);
      }
      setModalOpen(false);
      loadBranches();
    } catch (err) {
      toast.error(err.message || "Failed to save branch.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEnabled = async (branch) => {
    try {
      const nextState = !branch.isEnabled;
      await authApi.updateBranch(branch.id || branch._id, { isEnabled: nextState });
      toast.success(`Branch ${branch.code} ${nextState ? "enabled" : "disabled"}.`);
      loadBranches();
    } catch (err) {
      toast.error(err.message || "Failed to update branch status.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await authApi.deleteBranch(deleteTarget.id || deleteTarget._id);
      toast.success(`Branch ${deleteTarget.code} deleted.`);
      setDeleteTarget(null);
      loadBranches();
    } catch (err) {
      toast.error(err.message || "Cannot delete branch due to existing records.");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const totalSeats = branches.filter((b) => b.isEnabled).reduce((acc, b) => acc + (b.seats || 0), 0);
  const totalEnrolled = branches.reduce((acc, b) => acc + (b.enrolledStudents || 0), 0);

  return (
    <div className="admin-dash-container">
      <div className="pane-header-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: "1.4rem", color: "var(--text-primary, #0B1F3B)", fontWeight: 700, display: "flex", alignItems: "center", gap: 10 }}>
            <Layers size={22} color="#FF7A00" />
            Polytechnic Department & Branch Setup
          </h2>
          <p style={{ margin: "4px 0 0 0", color: "var(--text-secondary, #64748B)", fontSize: "0.9rem" }}>
            Persistent branch registry, intake quotas, HOD assignments, and dependency-safe lifecycle controls.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={loadBranches}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 14px", borderRadius: 9, border: "1px solid var(--border-color, #CBD5E1)", background: "var(--bg-card, #FFFFFF)", color: "var(--text-primary, #0B1F3B)", fontWeight: 600, cursor: "pointer" }}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
          {canManage && (
            <button
              type="button"
              onClick={openCreateModal}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 16px", borderRadius: 9, border: "none", background: "#0B1F3B", color: "#FFFFFF", fontWeight: 600, cursor: "pointer" }}
            >
              <Plus size={16} />
              Add Branch
            </button>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 18 }}>
        <div style={{ background: "var(--bg-card, #FFFFFF)", border: "1px solid var(--border-color, #E2E8F0)", borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: "0.78rem", color: "var(--text-secondary, #64748B)", fontWeight: 600 }}>Total Branches</div>
          <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--text-primary, #0B1F3B)", marginTop: 4 }}>{branches.length}</div>
        </div>
        <div style={{ background: "var(--bg-card, #FFFFFF)", border: "1px solid var(--border-color, #E2E8F0)", borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: "0.78rem", color: "var(--text-secondary, #64748B)", fontWeight: 600 }}>Active Intake Quota</div>
          <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "#FF7A00", marginTop: 4 }}>{totalSeats} Seats</div>
        </div>
        <div style={{ background: "var(--bg-card, #FFFFFF)", border: "1px solid var(--border-color, #E2E8F0)", borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: "0.78rem", color: "var(--text-secondary, #64748B)", fontWeight: 600 }}>Enrolled Students</div>
          <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "#16A34A", marginTop: 4 }}>{totalEnrolled}</div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div style={{ background: "var(--bg-card, #FFFFFF)", borderRadius: 14, border: "1px solid var(--border-color, #E2E8F0)", padding: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
          <div style={{ position: "relative", flex: "1 1 260px", maxWidth: 360 }}>
            <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#64748B" }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search branch code, name, or HOD..."
              style={{ width: "100%", padding: "9px 12px 9px 36px", borderRadius: 9, border: "1px solid var(--border-color, #CBD5E1)", background: "var(--input-bg, #F8FAFC)", color: "var(--text-primary, #0B1F3B)", fontSize: "0.88rem" }}
            />
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            {["all", "active", "disabled"].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setStatusFilter(f)}
                style={{
                  padding: "7px 14px",
                  borderRadius: 8,
                  border: "1px solid",
                  borderColor: statusFilter === f ? "#FF7A00" : "var(--border-color, #CBD5E1)",
                  background: statusFilter === f ? "rgba(255, 122, 0, 0.12)" : "transparent",
                  color: statusFilter === f ? "#FF7A00" : "var(--text-secondary, #64748B)",
                  fontWeight: 600,
                  fontSize: "0.82rem",
                  textTransform: "capitalize",
                  cursor: "pointer"
                }}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <SkeletonTable rows={5} cols={6} />
        ) : filteredBranches.length === 0 ? (
          <div style={{ textAlign: "center", padding: "36px 16px", color: "var(--text-secondary, #64748B)" }}>
            No branches match your current filter.
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Department Name</th>
                  <th>Seats / Enrolled</th>
                  <th>Semesters</th>
                  <th>Head of Department</th>
                  <th>Status</th>
                  {canManage && <th style={{ textAlign: "right" }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filteredBranches.map((dept) => (
                  <tr key={dept.id || dept.code} style={{ opacity: dept.isEnabled ? 1 : 0.65 }}>
                    <td>
                      <span style={{ fontWeight: 700, padding: "4px 9px", borderRadius: 6, background: "#EFF6FF", color: "#0B1F3B" }}>
                        {dept.code}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600, color: "var(--text-primary, #0F172A)" }}>{dept.name}</td>
                    <td>
                      <strong>{dept.seats}</strong> seats
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4, marginLeft: 8, fontSize: "0.78rem", color: "#64748B" }}>
                        <Users size={12} /> {dept.enrolledStudents || 0} enrolled
                      </span>
                    </td>
                    <td>{dept.semesters}</td>
                    <td>{dept.hodName || "Unassigned"}</td>
                    <td>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          padding: "4px 9px",
                          borderRadius: 6,
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          background: dept.isEnabled ? "#DCFCE7" : "#FEE2E2",
                          color: dept.isEnabled ? "#15803D" : "#B91C1C"
                        }}
                      >
                        {dept.isEnabled ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        {dept.isEnabled ? "Active" : "Disabled"}
                      </span>
                    </td>
                    {canManage && (
                      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        <button
                          type="button"
                          onClick={() => openEditModal(dept)}
                          title="Edit Branch"
                          style={{ padding: "6px 8px", marginRight: 6, borderRadius: 7, border: "1px solid var(--border-color, #CBD5E1)", background: "transparent", cursor: "pointer", color: "var(--text-primary, #0B1F3B)" }}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleEnabled(dept)}
                          title={dept.isEnabled ? "Disable Branch" : "Enable Branch"}
                          style={{ padding: "6px 8px", marginRight: 6, borderRadius: 7, border: "1px solid var(--border-color, #CBD5E1)", background: "transparent", cursor: "pointer", color: dept.isEnabled ? "#D97706" : "#16A34A" }}
                        >
                          {dept.isEnabled ? <PowerOff size={14} /> : <Power size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(dept)}
                          title="Delete Branch"
                          style={{ padding: "6px 8px", borderRadius: 7, border: "1px solid #FECACA", background: "#FEF2F2", cursor: "pointer", color: "#DC2626" }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Branch Modal */}
      {modalOpen && (
        <div className="cos-confirm-backdrop" role="presentation" onClick={() => !saving && setModalOpen(false)}>
          <div className="cos-confirm-dialog" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700 }}>
                {editingBranch ? `Edit Branch: ${editingBranch.code}` : "Create New Engineering Branch"}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748B" }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: 4 }}>Branch Code *</label>
                  <input
                    type="text"
                    value={formData.code}
                    disabled={Boolean(editingBranch)}
                    onChange={(e) => setFormData((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                    placeholder="e.g. CSE"
                    required
                    style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid #CBD5E1" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: 4 }}>Department Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Computer Science & Engineering"
                    required
                    style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid #CBD5E1" }}
                  />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: 4 }}>Approved Seats *</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={formData.seats}
                    onChange={(e) => setFormData((p) => ({ ...p, seats: e.target.value }))}
                    required
                    style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid #CBD5E1" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: 4 }}>Active Semesters</label>
                  <input
                    type="text"
                    value={formData.semesters}
                    onChange={(e) => setFormData((p) => ({ ...p, semesters: e.target.value }))}
                    placeholder="1 through 6"
                    style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid #CBD5E1" }}
                  />
                </div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: 4 }}>Head of Department</label>
                <input
                  type="text"
                  value={formData.hodName}
                  onChange={(e) => setFormData((p) => ({ ...p, hodName: e.target.value }))}
                  placeholder="e.g. Dr. Rajesh Verma"
                  style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid #CBD5E1" }}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button type="button" onClick={() => setModalOpen(false)} disabled={saving} className="cos-confirm-btn-cancel">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="cos-confirm-btn-ok cos-confirm-btn-primary">
                  {saving ? <Loader2 size={15} className="spin" /> : editingBranch ? "Save Changes" : "Create Branch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Engineering Branch"
        message={
          deleteTarget
            ? `Delete branch "${deleteTarget.code} — ${deleteTarget.name}"? Deletion is blocked automatically if students, subjects, timetables, or fee records reference this branch.`
            : ""
        }
        confirmLabel="Delete Branch"
        variant="danger"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  ShieldCheck, CheckCircle2, XCircle, Lock, Users, Info,
  Save, Loader2, Search, RefreshCw
} from "lucide-react";
import { authApi } from "../../services/authApi";
import { ConfirmDialog, useToast, SkeletonTable } from "../../components/ui";
import "./AdminDashboard.css";

const ROLE_KEYS = ["student", "teacher", "hod", "coordinator", "principal", "admin"];

export default function AdminRoles({ currentUser }) {
  const toast = useToast();
  const [permissions, setPermissions] = useState([]);
  const [roleCounts, setRoleCounts] = useState({});
  const [loadingPerms, setLoadingPerms] = useState(true);
  const [savingPerms, setSavingPerms] = useState(false);

  // Safe User Role Assignment state
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [pendingRoleChange, setPendingRoleChange] = useState(null);
  const [updatingRole, setUpdatingRole] = useState(false);

  const isAdmin = currentUser?.role === "admin";

  const loadData = useCallback(async () => {
    setLoadingPerms(true);
    setLoadingUsers(true);
    try {
      const [permRes, usersRes] = await Promise.all([
        authApi.getRolePermissions(),
        authApi.getManagementUsers({})
      ]);
      setPermissions(permRes?.permissions || []);
      setRoleCounts(permRes?.roleCounts || {});
      setUsers(usersRes?.users || []);
    } catch (err) {
      toast.error(err.message || "Failed to load RBAC configuration.");
    } finally {
      setLoadingPerms(false);
      setLoadingUsers(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleTogglePermission = (rowIndex, roleKey) => {
    if (!isAdmin) {
      toast.warning("Only System Administrators can modify the RBAC matrix.");
      return;
    }
    const row = permissions[rowIndex];
    if (!row) return;
    if (roleKey === "admin") {
      toast.warning("System Administrator permissions are protected and cannot be revoked.");
      return;
    }
    if (row.protectedAdmin && roleKey !== "principal") {
      toast.warning("Privilege-escalation guard: non-executive roles cannot be granted system administration access.");
      return;
    }

    setPermissions((prev) =>
      prev.map((item, idx) =>
        idx === rowIndex ? { ...item, [roleKey]: !item[roleKey] } : item
      )
    );
  };

  const handleSavePermissions = async () => {
    if (!isAdmin) return;
    setSavingPerms(true);
    try {
      const res = await authApi.updateRolePermissions(permissions);
      setPermissions(res?.permissions || permissions);
      toast.success("Role permissions saved and recorded in Audit Log.");
    } catch (err) {
      toast.error(err.message || "Failed to save role permissions.");
    } finally {
      setSavingPerms(false);
    }
  };

  const filteredUsers = useMemo(() => {
    if (!userSearch.trim()) return users.slice(0, 15);
    const q = userSearch.toLowerCase();
    return users
      .filter(
        (u) =>
          (u.fullName || "").toLowerCase().includes(q) ||
          (u.email || "").toLowerCase().includes(q) ||
          (u.role || "").toLowerCase().includes(q)
      )
      .slice(0, 20);
  }, [users, userSearch]);

  const requestRoleAssignment = (user, nextRole) => {
    if (!isAdmin) {
      toast.warning("Only System Administrators can reassign user roles.");
      return;
    }
    if (user.id === currentUser?.id || user._id === currentUser?.id) {
      toast.warning("Self-role modification is blocked for security.");
      return;
    }
    if (nextRole === user.role) return;
    setPendingRoleChange({ user, nextRole });
  };

  const executeRoleAssignment = async () => {
    if (!pendingRoleChange) return;
    setUpdatingRole(true);
    try {
      const { user, nextRole } = pendingRoleChange;
      await authApi.updateUserStatus(user.id || user._id, { role: nextRole });
      toast.success(`Updated ${user.fullName}'s role to ${nextRole.toUpperCase()} (Audit Logged).`);
      setPendingRoleChange(null);
      loadData();
    } catch (err) {
      toast.error(err.message || "Failed to reassign user role.");
    } finally {
      setUpdatingRole(false);
    }
  };

  return (
    <div className="admin-dash-container">
      <div className="pane-header-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: "1.4rem", color: "var(--text-primary, #0B1F3B)", fontWeight: 700, display: "flex", alignItems: "center", gap: 10 }}>
            <ShieldCheck size={22} color="#FF7A00" />
            Role-Based Access Control (RBAC) Matrix
          </h2>
          <p style={{ margin: "4px 0 0 0", color: "var(--text-secondary, #64748B)", fontSize: "0.9rem" }}>
            Persistent role permissions, protected Principal/Admin safeguards, and audited role assignments.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={loadData}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 14px", borderRadius: 9, border: "1px solid var(--border-color, #CBD5E1)", background: "var(--bg-card, #FFFFFF)", color: "var(--text-primary, #0B1F3B)", fontWeight: 600, cursor: "pointer" }}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={handleSavePermissions}
              disabled={savingPerms || loadingPerms}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 16px", borderRadius: 9, border: "none", background: "#0B1F3B", color: "#FFFFFF", fontWeight: 600, cursor: "pointer" }}
            >
              {savingPerms ? <Loader2 size={15} className="spin" /> : <Save size={15} />}
              Save Matrix
            </button>
          )}
        </div>
      </div>

      {/* Role Distribution Summary */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))", gap: 12, marginBottom: 18 }}>
        {ROLE_KEYS.map((rk) => (
          <div key={rk} style={{ background: "var(--bg-card, #FFFFFF)", border: "1px solid var(--border-color, #E2E8F0)", borderRadius: 12, padding: 14 }}>
            <div style={{ fontSize: "0.75rem", textTransform: "uppercase", fontWeight: 700, color: "#64748B" }}>{rk}</div>
            <div style={{ fontSize: "1.35rem", fontWeight: 800, color: rk === "admin" || rk === "principal" ? "#FF7A00" : "var(--text-primary, #0B1F3B)", marginTop: 4 }}>
              {roleCounts[rk] || 0}
            </div>
          </div>
        ))}
      </div>

      {/* Persistent Permissions Matrix */}
      <div style={{ background: "var(--bg-card, #FFFFFF)", borderRadius: 14, border: "1px solid var(--border-color, #E2E8F0)", padding: 24, marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", borderRadius: 8, background: "#EFF6FF", color: "#0B1F3B", marginBottom: 20 }}>
          <Info size={16} color="#FF7A00" />
          <span style={{ fontSize: "0.85rem" }}>
            All API routes enforce server-side JWT verification and Express RBAC middleware. Admin and protected system rows are locked against privilege escalation.
          </span>
        </div>

        {loadingPerms ? (
          <SkeletonTable rows={6} cols={7} />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Functional Capability</th>
                  {ROLE_KEYS.map((rk) => (
                    <th key={rk} style={{ textAlign: "center", textTransform: "capitalize" }}>{rk}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {permissions.map((p, idx) => (
                  <tr key={p.id || idx}>
                    <td style={{ fontWeight: 600, color: "var(--text-primary, #0F172A)" }}>
                      {p.module}
                      {p.protectedAdmin && (
                        <span style={{ marginLeft: 8, fontSize: "0.7rem", padding: "2px 6px", borderRadius: 5, background: "#FEF3C7", color: "#B45309", fontWeight: 700 }}>
                          Protected
                        </span>
                      )}
                    </td>
                    {ROLE_KEYS.map((rk) => {
                      const granted = Boolean(p[rk]);
                      const locked = rk === "admin" || (p.protectedAdmin && rk !== "principal") || !isAdmin;
                      return (
                        <td key={rk} style={{ textAlign: "center" }}>
                          <button
                            type="button"
                            onClick={() => handleTogglePermission(idx, rk)}
                            disabled={locked}
                            title={locked ? "Protected permission" : `Toggle ${rk} access`}
                            style={{
                              background: "transparent",
                              border: "none",
                              cursor: locked ? "not-allowed" : "pointer",
                              opacity: locked && rk !== "admin" ? 0.65 : 1,
                              padding: 4
                            }}
                          >
                            {rk === "admin" ? (
                              <Lock size={15} color="#0B1F3B" />
                            ) : granted ? (
                              <CheckCircle2 size={17} color="#16A34A" />
                            ) : (
                              <XCircle size={17} color="#CBD5E1" />
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Safe Role Assignment Panel */}
      <div style={{ background: "var(--bg-card, #FFFFFF)", borderRadius: 14, border: "1px solid var(--border-color, #E2E8F0)", padding: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
              <Users size={18} color="#FF7A00" />
              Audited Role Assignment
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: "0.82rem", color: "#64748B" }}>
              Self-elevation is blocked. Every role change is recorded in the immutable Audit Log.
            </p>
          </div>
          <div style={{ position: "relative", width: 280, maxWidth: "100%" }}>
            <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#64748B" }} />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search user name, email, role..."
              style={{ width: "100%", padding: "8px 12px 8px 34px", borderRadius: 8, border: "1px solid var(--border-color, #CBD5E1)", fontSize: "0.85rem" }}
            />
          </div>
        </div>

        {loadingUsers ? (
          <SkeletonTable rows={4} cols={4} />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Assigned Role</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const uid = u.id || u._id;
                  const isSelf = uid === currentUser?.id;
                  return (
                    <tr key={uid}>
                      <td style={{ fontWeight: 600 }}>{u.fullName} {isSelf && <span style={{ fontSize: "0.72rem", color: "#FF7A00" }}>(You)</span>}</td>
                      <td style={{ fontSize: "0.85rem", color: "#64748B" }}>{u.email}</td>
                      <td>
                        <span style={{ padding: "3px 8px", borderRadius: 6, fontSize: "0.75rem", fontWeight: 700, background: u.status === "verified" || u.status === "active" ? "#DCFCE7" : "#FEF3C7", color: u.status === "verified" || u.status === "active" ? "#15803D" : "#B45309" }}>
                          {u.status}
                        </span>
                      </td>
                      <td>
                        <select
                          value={u.role}
                          disabled={!isAdmin || isSelf}
                          onChange={(e) => requestRoleAssignment(u, e.target.value)}
                          style={{ padding: "6px 10px", borderRadius: 7, border: "1px solid #CBD5E1", fontSize: "0.83rem", fontWeight: 600, textTransform: "capitalize" }}
                        >
                          {ROLE_KEYS.map((rk) => (
                            <option key={rk} value={rk}>{rk}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingRoleChange)}
        title="Confirm Role Reassignment"
        message={
          pendingRoleChange
            ? `Change ${pendingRoleChange.user.fullName}'s role from "${pendingRoleChange.user.role}" to "${pendingRoleChange.nextRole}"? This will immediately alter their backend API permissions and be logged.`
            : ""
        }
        confirmLabel="Confirm Role Change"
        variant="warning"
        loading={updatingRole}
        onCancel={() => setPendingRoleChange(null)}
        onConfirm={executeRoleAssignment}
      />
    </div>
  );
}

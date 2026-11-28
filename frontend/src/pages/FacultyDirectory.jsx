import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Search,
  Building2,
  Briefcase,
  ArrowUpDown,
  GraduationCap,
  BookOpen,
  ArrowRight,
  Mail,
  Phone,
  X,
  Loader2,
  AlertTriangle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Save,
  BadgeCheck,
  Users
} from "lucide-react";
import { authApi } from "../services/authApi";
import { assetUrl } from "../utils/assetUrl";
import { useToast, SkeletonCard } from "../components/ui";
import "./FacultyDirectory.css";

const DEPARTMENTS = [
  { value: "", label: "All Departments" },
  { value: "CSE", label: "Computer Science & Engineering" },
  { value: "Mechanical", label: "Mechanical Engineering" },
  { value: "Electrical", label: "Electrical Engineering" },
  { value: "Civil", label: "Civil Engineering" },
  { value: "ECE", label: "Electronics & Communication" }
];

const DESIGNATIONS = [
  { value: "", label: "All Designations" },
  { value: "Professor", label: "Professor" },
  { value: "Associate Professor", label: "Associate Professor" },
  { value: "Assistant Professor", label: "Assistant Professor" },
  { value: "Senior Faculty", label: "Senior Faculty" },
  { value: "Lecturer", label: "Lecturer" },
  { value: "Head of Department", label: "Head of Department" }
];

const STATUS_OPTIONS = [
  { value: "ALL", label: "All Status" },
  { value: "active", label: "Active" },
  { value: "leave", label: "On Leave" },
  { value: "inactive", label: "Inactive" }
];

const SORT_OPTIONS = [
  { value: "default", label: "Sort By" },
  { value: "name_asc", label: "Name (A → Z)" },
  { value: "name_desc", label: "Name (Z → A)" },
  { value: "emp_asc", label: "Employee ID" },
  { value: "workload_desc", label: "Workload (High → Low)" }
];

const PAGE_LIMIT = 12;

function formatDeptName(dept) {
  const map = {
    CSE: "Computer Science & Engineering",
    ME: "Mechanical Engineering",
    Mechanical: "Mechanical Engineering",
    EE: "Electrical Engineering",
    Electrical: "Electrical Engineering",
    CE: "Civil Engineering",
    Civil: "Civil Engineering",
    ECE: "Electronics & Communication"
  };
  return map[dept] || dept || "Engineering Department";
}

function getStatusBadge(teacher) {
  if (teacher?.onLeaveToday) {
    return { key: "leave", label: "On Leave" };
  }
  const st = String(teacher?.status || "active").toLowerCase();
  if (st === "suspended" || st === "rejected" || st === "pending" || st === "inactive") {
    return { key: "inactive", label: "Inactive" };
  }
  return { key: "active", label: "Active" };
}

function getInitials(name) {
  const parts = String(name || "F").trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return String(name || "FA").slice(0, 2).toUpperCase();
}

/* ======================================================
   FACULTY PROFILE DETAIL DRAWER (WITH ADMIN/HOD EDIT)
   ====================================================== */
function FacultyProfileDrawer({ facultyId, canEdit, onClose, onUpdated }) {
  const toast = useToast();
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    designation: "",
    department: "",
    subjects: "",
    responsibilities: "",
    bio: ""
  });

  useEffect(() => {
    if (!facultyId) return;
    let active = true;
    setLoading(true);
    setError("");
    setEditing(false);

    authApi
      .getFacultyDetails(facultyId)
      .then((res) => {
        if (!active) return;
        setProfileData(res);
        const t = res?.teacher;
        if (t) {
          setEditForm({
            designation: t.designation || "",
            department: t.department || "",
            subjects: Array.isArray(t.subjects) ? t.subjects.join(", ") : "",
            responsibilities: t.responsibilities || "",
            bio: t.bio || ""
          });
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load faculty profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [facultyId]);

  if (!facultyId) return null;

  const teacher = profileData?.teacher;
  const timetableSlots = profileData?.timetableSlots || [];
  const workload = profileData?.workload;
  const statusInfo = getStatusBadge(teacher);

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!teacher) return;
    setSaving(true);
    try {
      const payload = {
        designation: editForm.designation.trim(),
        department: editForm.department.trim(),
        subjects: editForm.subjects
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        responsibilities: editForm.responsibilities.trim(),
        bio: editForm.bio.trim()
      };
      await authApi.updateTeacherProfile(teacher.id || teacher.profileId, payload);
      toast.success("Faculty profile updated.");
      setEditing(false);
      const refreshed = await authApi.getFacultyDetails(facultyId);
      setProfileData(refreshed);
      onUpdated?.();
    } catch (err) {
      toast.error(err.message || "Failed to update faculty profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fd-drawer-backdrop" onClick={onClose} role="presentation">
      <aside
        className="fd-profile-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Faculty Profile Details"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="fd-drawer-head">
          <div className="fd-drawer-head-title">
            <BadgeCheck size={18} color="#FF7A00" />
            <span>Faculty Profile</span>
          </div>
          <div className="fd-drawer-head-actions">
            {canEdit && teacher && !editing && (
              <button
                type="button"
                className="fd-drawer-edit-btn"
                onClick={() => setEditing(true)}
              >
                <Edit3 size={14} />
                <span>Edit</span>
              </button>
            )}
            <button
              type="button"
              className="fd-drawer-close-btn"
              onClick={onClose}
              aria-label="Close profile drawer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="fd-drawer-state">
            <Loader2 size={28} className="spin" />
            <p>Loading faculty record...</p>
          </div>
        ) : error ? (
          <div className="fd-drawer-state fd-drawer-error">
            <AlertTriangle size={24} />
            <p>{error}</p>
          </div>
        ) : teacher ? (
          <div className="fd-drawer-body">
            <div className="fd-drawer-hero">
              {teacher.avatarUrl ? (
                <img src={teacher.avatarUrl} alt={teacher.name} className="fd-drawer-avatar" />
              ) : (
                <div className="fd-drawer-initials">{getInitials(teacher.name)}</div>
              )}
              <div className="fd-drawer-identity">
                <div className="fd-drawer-name-row">
                  <h2>{teacher.name}</h2>
                  <span className={`fd-status-pill ${statusInfo.key}`}>
                    <span className="fd-status-dot" />
                    {statusInfo.label}
                  </span>
                </div>
                <p className="fd-drawer-desig">{teacher.designation}</p>
                <p className="fd-drawer-dept">{formatDeptName(teacher.department)}</p>
                <span className="fd-drawer-emp">EMP ID: {teacher.employeeId || "N/A"}</span>
              </div>
            </div>

            {editing ? (
              <form className="fd-drawer-edit-form" onSubmit={handleSaveEdit}>
                <label>
                  Designation
                  <input
                    type="text"
                    value={editForm.designation}
                    onChange={(e) => setEditForm((p) => ({ ...p, designation: e.target.value }))}
                  />
                </label>
                <label>
                  Department
                  <input
                    type="text"
                    value={editForm.department}
                    onChange={(e) => setEditForm((p) => ({ ...p, department: e.target.value }))}
                  />
                </label>
                <label>
                  Subjects (comma separated)
                  <input
                    type="text"
                    value={editForm.subjects}
                    onChange={(e) => setEditForm((p) => ({ ...p, subjects: e.target.value }))}
                  />
                </label>
                <label>
                  Responsibilities
                  <input
                    type="text"
                    value={editForm.responsibilities}
                    onChange={(e) => setEditForm((p) => ({ ...p, responsibilities: e.target.value }))}
                  />
                </label>
                <label>
                  Academic Bio
                  <textarea
                    rows={3}
                    value={editForm.bio}
                    onChange={(e) => setEditForm((p) => ({ ...p, bio: e.target.value }))}
                  />
                </label>
                <div className="fd-drawer-form-actions">
                  <button type="button" className="fd-btn-outline" onClick={() => setEditing(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="fd-btn-primary" disabled={saving}>
                    {saving ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            ) : (
              <>
                {/* Contact Actions */}
                {(teacher.email || teacher.phone) && (
                  <div className="fd-drawer-section">
                    <h4>Contact Information</h4>
                    <div className="fd-drawer-contacts">
                      {teacher.email && (
                        <a href={`mailto:${teacher.email}`} className="fd-contact-chip">
                          <Mail size={14} />
                          <span>{teacher.email}</span>
                        </a>
                      )}
                      {teacher.phone && (
                        <a href={`tel:${teacher.phone}`} className="fd-contact-chip">
                          <Phone size={14} />
                          <span>{teacher.phone}</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* Subjects */}
                <div className="fd-drawer-section">
                  <h4>Assigned Subjects</h4>
                  {Array.isArray(teacher.subjects) && teacher.subjects.length > 0 ? (
                    <div className="fd-drawer-subjects">
                      {teacher.subjects.map((subj) => (
                        <span key={subj} className="fd-subject-chip">{subj}</span>
                      ))}
                    </div>
                  ) : (
                    <p className="fd-muted-text">No subjects mapped yet.</p>
                  )}
                </div>

                {/* Workload */}
                {workload && (
                  <div className="fd-drawer-section">
                    <h4>Weekly Teaching Load</h4>
                    <div className="fd-workload-box">
                      <Clock size={16} color="#FF7A00" />
                      <span>
                        <strong>{workload.weeklyHours ?? timetableSlots.length}</strong> periods/week scheduled
                      </span>
                    </div>
                  </div>
                )}

                {/* Bio / Responsibilities */}
                {(teacher.bio || teacher.responsibilities) && (
                  <div className="fd-drawer-section">
                    <h4>Academic Profile</h4>
                    {teacher.responsibilities && (
                      <p className="fd-drawer-resp"><strong>Responsibilities:</strong> {teacher.responsibilities}</p>
                    )}
                    {teacher.bio && <p className="fd-drawer-bio">{teacher.bio}</p>}
                  </div>
                )}

                {/* Weekly Schedule */}
                <div className="fd-drawer-section">
                  <h4>Scheduled Timetable Slots ({timetableSlots.length})</h4>
                  {timetableSlots.length === 0 ? (
                    <p className="fd-muted-text">No active timetable slots assigned.</p>
                  ) : (
                    <div className="fd-slot-list">
                      {timetableSlots.slice(0, 8).map((slot, idx) => (
                        <div key={slot.id || idx} className="fd-slot-item">
                          <span className="fd-slot-day">{slot.dayOfWeek}</span>
                          <span className="fd-slot-subj">{slot.subject}</span>
                          <span className="fd-slot-meta">{slot.branch} · {slot.semester}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        ) : null}
      </aside>
    </div>
  );
}

/* ======================================================
   MAIN FACULTY DIRECTORY COMPONENT
   ====================================================== */
export default function FacultyDirectory({ currentUser: propUser, callerRole }) {
  const currentUser = propUser || authApi.getCurrentUser();
  const role = callerRole || currentUser?.role || "student";
  const canEdit = ["admin", "principal", "hod"].includes(role);
  const searchInputRef = useRef(null);

  const [facultyList, setFacultyList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Filters matching reference horizontal toolbar
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [designation, setDesignation] = useState("");
  const [status, setStatus] = useState("ALL");
  const [sortBy, setSortBy] = useState("default");

  // Profile Drawer
  const [drawerFacultyId, setDrawerFacultyId] = useState(null);

  const buildParams = useCallback(
    (overrides = {}) => {
      const p = {
        page: overrides.page ?? page,
        limit: PAGE_LIMIT
      };
      const s = overrides.search !== undefined ? overrides.search : search;
      if (s.trim()) p.search = s.trim();

      const d = overrides.department !== undefined ? overrides.department : department;
      if (d) p.department = d;

      const des = overrides.designation !== undefined ? overrides.designation : designation;
      if (des) p.designation = des;

      const st = overrides.status !== undefined ? overrides.status : status;
      if (st && st !== "ALL") p.status = st;

      const sb = overrides.sortBy !== undefined ? overrides.sortBy : sortBy;
      if (sb === "name_asc") {
        p.sort = "name";
        p.order = "asc";
      } else if (sb === "name_desc") {
        p.sort = "name";
        p.order = "desc";
      } else if (sb === "emp_asc") {
        p.sort = "employeeId";
        p.order = "asc";
      } else if (sb === "workload_desc") {
        p.sort = "workload";
        p.order = "desc";
      }
      return p;
    },
    [page, search, department, designation, status, sortBy]
  );

  const loadFaculty = useCallback(async (params) => {
    setLoading(true);
    setError("");
    try {
      const res = await authApi.getFacultyDirectory(params);
      const list = res?.teachers || [];
      setFacultyList(list);
      setTotal(res?.pagination?.totalCount ?? list.length);
      setTotalPages(res?.pagination?.totalPages || Math.ceil(list.length / PAGE_LIMIT) || 1);
    } catch (err) {
      setError(err.message || "Failed to load faculty directory.");
      setFacultyList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced reload when filters/search change
  useEffect(() => {
    const timer = setTimeout(() => {
      loadFaculty(buildParams());
    }, 220);
    return () => clearTimeout(timer);
  }, [buildParams, loadFaculty]);

  const handleFilterChange = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch("");
    setDepartment("");
    setDesignation("");
    setStatus("ALL");
    setSortBy("default");
    setPage(1);
  };

  const hasActiveFilters = Boolean(search || department || designation || status !== "ALL" || sortBy !== "default");

  return (
    <div className="fd-page">
      {/* 1. HERO BANNER */}
      <section className="fd-hero-card" aria-label="Faculty Directory Header">
        <div className="fd-hero-copy">
          <h1 className="fd-hero-title">
            Faculty <span>Directory</span>
          </h1>
          <p className="fd-hero-subtitle">
            Explore our experienced and dedicated faculty members
          </p>
          <span className="fd-hero-accent-line" aria-hidden="true" />
        </div>

        <div className="fd-hero-media" aria-hidden="true">
          <img
            src={assetUrl("/subharti-polytechnic-main-building.jpg")}
            alt="Subharti Polytechnic Campus"
            className="fd-hero-img"
          />
          <div className="fd-hero-fade" />
          <div className="fd-hero-corner-stripes">
            <span className="fd-stripe-navy" />
            <span className="fd-stripe-orange" />
          </div>
        </div>
      </section>

      {/* 2. HORIZONTAL SEARCH & FILTER TOOLBAR */}
      <section className="fd-toolbar" aria-label="Faculty Search and Filters">
        <div className="fd-search-wrap">
          <Search size={17} className="fd-field-icon" />
          <input
            ref={searchInputRef}
            type="text"
            className="fd-search-input"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search faculty by name or employee ID..."
            aria-label="Search faculty by name or employee ID"
          />
          {search && (
            <button
              type="button"
              className="fd-search-clear"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="fd-select-wrap">
          <Building2 size={16} className="fd-field-icon" />
          <select
            className="fd-select"
            value={department}
            onChange={handleFilterChange(setDepartment)}
            aria-label="Filter by department"
          >
            {DEPARTMENTS.map((d) => (
              <option key={d.value || "all"} value={d.value}>{d.label}</option>
            ))}
          </select>
        </div>

        <div className="fd-select-wrap">
          <Briefcase size={16} className="fd-field-icon" />
          <select
            className="fd-select"
            value={designation}
            onChange={handleFilterChange(setDesignation)}
            aria-label="Filter by designation"
          >
            {DESIGNATIONS.map((d) => (
              <option key={d.value || "all"} value={d.value}>{d.label}</option>
            ))}
          </select>
        </div>

        <div className="fd-select-wrap">
          <span className={`fd-filter-dot ${status === "leave" ? "leave" : status === "inactive" ? "inactive" : "active"}`} aria-hidden="true" />
          <select
            className="fd-select"
            value={status}
            onChange={handleFilterChange(setStatus)}
            aria-label="Filter by status"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        <div className="fd-select-wrap">
          <ArrowUpDown size={15} className="fd-field-icon" />
          <select
            className="fd-select"
            value={sortBy}
            onChange={handleFilterChange(setSortBy)}
            aria-label="Sort faculty"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </section>

      {/* 3. DIRECTORY CARDS GRID */}
      {loading ? (
        <div className="fd-grid">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonCard key={idx} lines={4} />
          ))}
        </div>
      ) : error ? (
        <div className="fd-state-box">
          <AlertTriangle size={28} color="#DC2626" />
          <h3>Unable to Load Faculty Directory</h3>
          <p>{error}</p>
          <button
            type="button"
            className="fd-btn-primary"
            onClick={() => loadFaculty(buildParams())}
          >
            <RefreshCw size={15} />
            <span>Retry</span>
          </button>
        </div>
      ) : facultyList.length === 0 ? (
        <div className="fd-state-box">
          <Users size={30} color="#64748B" />
          <h3>No Faculty Members Found</h3>
          <p>
            {hasActiveFilters
              ? "No faculty records match your current search or filter criteria."
              : "No faculty profiles are currently registered in the directory."}
          </p>
          {hasActiveFilters && (
            <button type="button" className="fd-btn-outline" onClick={resetFilters}>
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="fd-grid">
            {facultyList.map((teacher) => {
              const tid = teacher.id || teacher.profileId;
              const statusInfo = getStatusBadge(teacher);
              const topTwoSubjects = Array.isArray(teacher.subjects) && teacher.subjects.length > 0
                ? teacher.subjects.slice(0, 2).join(", ")
                : "Academic Faculty";

              return (
                <article key={tid} className="fd-card">
                  <div className="fd-card-photo-wrap">
                    {teacher.avatarUrl ? (
                      <img
                        src={teacher.avatarUrl}
                        alt={teacher.name}
                        className="fd-card-photo"
                        loading="lazy"
                      />
                    ) : (
                      <div className="fd-card-initials" aria-label={teacher.name}>
                        {getInitials(teacher.name)}
                      </div>
                    )}
                  </div>

                  <div className="fd-card-body">
                    <div className="fd-card-top">
                      <h3 className="fd-card-name" title={teacher.name}>
                        {teacher.name}
                      </h3>
                      <span className={`fd-status-pill ${statusInfo.key}`}>
                        <span className="fd-status-dot" />
                        {statusInfo.label}
                      </span>
                    </div>

                    <div className="fd-card-meta">
                      <div className="fd-meta-row" title={teacher.designation}>
                        <GraduationCap size={14} className="fd-meta-icon" />
                        <span>{teacher.designation || "Faculty Member"}</span>
                      </div>
                      <div className="fd-meta-row" title={formatDeptName(teacher.department)}>
                        <Building2 size={14} className="fd-meta-icon" />
                        <span>{formatDeptName(teacher.department)}</span>
                      </div>
                      <div className="fd-meta-emp">
                        EMP ID: {teacher.employeeId || "N/A"}
                      </div>
                      <div className="fd-meta-row fd-meta-subjects" title={topTwoSubjects}>
                        <BookOpen size={14} className="fd-meta-icon" />
                        <span>{topTwoSubjects}</span>
                      </div>
                    </div>

                    <div className="fd-card-actions">
                      <button
                        type="button"
                        className="fd-view-btn"
                        onClick={() => setDrawerFacultyId(tid)}
                      >
                        <span>View Profile</span>
                        <ArrowRight size={14} />
                      </button>

                      {teacher.email && (
                        <a
                          href={`mailto:${teacher.email}`}
                          className="fd-icon-btn"
                          title={teacher.email}
                          aria-label={`Email ${teacher.name}`}
                        >
                          <Mail size={14} />
                        </a>
                      )}

                      {teacher.phone && (
                        <a
                          href={`tel:${teacher.phone}`}
                          className="fd-icon-btn"
                          title={teacher.phone}
                          aria-label={`Call ${teacher.name}`}
                        >
                          <Phone size={14} />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="fd-pagination">
              <span className="fd-page-meta">
                Showing {facultyList.length} of {total} faculty members
              </span>
              <div className="fd-page-controls">
                <button
                  type="button"
                  className="fd-page-btn"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="fd-page-num">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  className="fd-page-btn"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Next page"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* 4. INSTITUTIONAL FOOTER */}
      <footer className="fd-footer">
        <span className="fd-footer-left">
          © 2026 CollegeOS, Subharti Polytechnic, Meerut | Empowering Education, Building Future
        </span>
        <span className="fd-footer-right">
          <strong className="fd-footer-brand">
            Subharti <span>Polytechnic</span>
          </strong>
          <span className="fd-footer-motto">
            <GraduationCap size={14} />
            Learn • Innovate • Excel
          </span>
        </span>
      </footer>

      {/* 5. PROFILE DETAIL DRAWER */}
      <FacultyProfileDrawer
        facultyId={drawerFacultyId}
        canEdit={canEdit}
        onClose={() => setDrawerFacultyId(null)}
        onUpdated={() => loadFaculty(buildParams())}
      />
    </div>
  );
}

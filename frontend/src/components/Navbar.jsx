import { useEffect, useRef, useState } from "react";
import {
  X,
  LogIn,
  ArrowRight,
  Briefcase,
  User,
  LogOut,
  LayoutDashboard,
  Sun,
  Moon,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Cpu,
  Cog,
  Zap,
  Building2,
  Radio,
  BookOpen,
  FileText,
  GraduationCap,
  FlaskConical,
  Trophy,
  Compass,
  Sparkles,
  Users,
  Calendar,
  FileCheck,
  Calculator,
  Bell,
  Phone
} from "lucide-react";
import { authApi } from "../services/authApi";
import { useTheme } from "../context/ThemeContext";
import { assetUrl } from "../utils/assetUrl";
import "./Navbar.css";

/* ==========================================================================
   PLACEMENT TICKER DATA — Real corporate recruitment partners
   ========================================================================== */
const BRANCHES = [
  {
    id: "cse",
    label: "Computer Science",
    color: "#3B82F6",
    companies: [
      { name: "TCS", domain: "tcs.com" },
      { name: "Infosys", domain: "infosys.com" },
      { name: "Wipro", domain: "wipro.com" },
      { name: "HCL Tech", domain: "hcltech.com" },
      { name: "Tech Mahindra", domain: "techmahindra.com" },
      { name: "Cognizant", domain: "cognizant.com" },
    ],
  },
  {
    id: "mech",
    label: "Mechanical",
    color: "#F97316",
    companies: [
      { name: "Maruti Suzuki", domain: "marutisuzuki.com" },
      { name: "Hero MotoCorp", domain: "heromotocorp.com" },
      { name: "Bajaj Auto", domain: "bajajauto.com" },
      { name: "Mahindra", domain: "mahindra.com" },
      { name: "TVS Motor", domain: "tvsmotor.com" },
    ],
  },
  {
    id: "civil",
    label: "Civil",
    color: "#10B981",
    companies: [
      { name: "L&T", domain: "larsentoubro.com" },
      { name: "Tata Projects", domain: "tataprojects.com" },
      { name: "Shapoorji Pallonji", domain: "shapoorjipallonji.com" },
      { name: "GMR Group", domain: "gmrgroup.in" },
    ],
  },
  {
    id: "elec",
    label: "Electrical",
    color: "#F59E0B",
    companies: [
      { name: "Havells", domain: "havells.com" },
      { name: "Polycab", domain: "polycab.com" },
      { name: "Siemens", domain: "siemens.com" },
      { name: "Schneider Electric", domain: "se.com" },
      { name: "ABB", domain: "abb.com" },
    ],
  },
  {
    id: "ece",
    label: "Electronics",
    color: "#06B6D4",
    companies: [
      { name: "Samsung", domain: "samsung.com" },
      { name: "Bosch", domain: "bosch.com" },
      { name: "Dixon Technologies", domain: "dixoninfo.com" },
      { name: "Bharat Electronics", domain: "bel-india.in" },
    ],
  },
];

const TOTAL_COMPANIES = BRANCHES.reduce((n, b) => n + b.companies.length, 0);
const TICKER_SECONDS = TOTAL_COMPANIES * 2.8;

/* ==========================================================================
   NAVIGATION STRUCTURE — Verified existing routes & sections
   ========================================================================== */
const ACADEMICS_MENU = {
  key: "academics",
  label: "Academics",
  columns: [
    {
      heading: "Programs",
      items: [
        { label: "Computer Science & Engineering", type: "section", id: "departments", icon: Cpu },
        { label: "Mechanical Engineering", type: "section", id: "departments", icon: Cog },
        { label: "Electrical Engineering", type: "section", id: "departments", icon: Zap },
        { label: "Civil Engineering", type: "section", id: "departments", icon: Building2 },
        { label: "Electronics & Communication Engineering", type: "section", id: "departments", icon: Radio },
      ],
    },
    {
      heading: "Academic Resources",
      items: [
        { label: "Curriculum", type: "route", route: "curriculum", icon: BookOpen, desc: "AICTE-aligned diploma structure" },
        { label: "Semester-wise Syllabus", type: "route", route: "curriculum", icon: FileText, desc: "6-semester credit & lab breakdown" },
        { label: "Academic Information", type: "section", id: "departments", icon: GraduationCap, desc: "Intake, duration & branch overview" },
      ],
    },
  ],
  featured: {
    heading: "Explore Our Academic Programs",
    description: "Hands-on 3-year engineering diplomas and direct 2nd-year lateral entry across 5 core branches.",
    image: "/branch-cse.jpg",
    imageAlt: "Subharti Polytechnic Engineering Laboratory",
    ctaLabel: "View Programs",
    action: { type: "section", id: "departments" },
  },
};

const CAMPUS_MENU = {
  key: "campus",
  label: "Campus",
  columns: [
    {
      heading: "Facilities",
      items: [
        { label: "Infrastructure & Facilities", type: "section", id: "facilities", icon: Building2, desc: "Smart classrooms & academic blocks" },
        { label: "Laboratories", type: "section", id: "facilities", icon: FlaskConical, desc: "50+ industry-grade testing bays" },
        { label: "Library", type: "section", id: "facilities", icon: BookOpen, desc: "50,000+ volumes & digital journals" },
        { label: "Campus Facilities", type: "section", id: "facilities", icon: Trophy, desc: "Athletics arena & student amenities" },
      ],
    },
    {
      heading: "Experience",
      items: [
        { label: "360° Campus Tour", type: "route", route: "360-tour", icon: Compass, desc: "Interactive campus & lab hotspots" },
        { label: "Life & Labs", type: "route", route: "life-labs", icon: Sparkles, desc: "Campus infrastructure & student life" },
        { label: "Student Activities", type: "route", route: "life-labs", icon: Users, desc: "Technical clubs, robotics & SAE wings" },
        { label: "Technical Events", type: "route", route: "life-labs", icon: Calendar, desc: "TechnoVision 2026 & RoboWars" },
      ],
    },
  ],
  featured: {
    heading: "Experience Our Campus",
    description: "Explore our workshops, computing centers, and green academic campus in interactive 360°.",
    image: "/subharti-polytechnic-main-building.jpg",
    imageAlt: "Subharti Polytechnic College Main Building",
    ctaLabel: "Launch 360° Campus Tour",
    action: { type: "route", route: "360-tour" },
  },
};

const MORE_MENU = {
  key: "more",
  label: "More",
  heading: "Admissions & Campus Info",
  items: [
    { label: "Admissions", type: "route", route: "admissions", icon: FileCheck },
    { label: "Fees & Aid", type: "route", route: "fees-aid", icon: Calculator },
    { label: "Faculty Profiles", type: "route", route: "faculty-profiles", icon: Users },
    { label: "Notices", type: "section", id: "notices", icon: Bell },
    { label: "Contact", type: "section", id: "contact", icon: Phone },
  ],
};

const ALL_SECTION_IDS = ["home", "about", "departments", "facilities", "placements", "notices", "contact"];

const ROUTE_TO_GROUP = {
  curriculum: "academics",
  "360-tour": "campus",
  "life-labs": "campus",
  admissions: "more",
  "fees-aid": "more",
  "faculty-profiles": "more",
};

const SECTION_TO_GROUP = {
  home: "home",
  about: "about",
  departments: "academics",
  facilities: "campus",
  placements: "placements",
  notices: "more",
  contact: "more",
};

/* ==========================================================================
   TICKER LOGO & ROUND
   ========================================================================== */
function Logo({ name, domain, src, color }) {
  const sources = [
    src,
    domain && `https://www.google.com/s2/favicons?domain=${domain}&sz=64`,
  ].filter(Boolean);

  const [i, setI] = useState(0);

  if (i >= sources.length) {
    return (
      <span className="tk-mono" style={{ "--c": color }} aria-hidden="true">
        {name.trim().charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      key={sources[i]}
      src={sources[i]}
      alt=""
      className="tk-logo"
      loading="lazy"
      decoding="async"
      draggable="false"
      referrerPolicy="no-referrer"
      onError={() => setI((n) => n + 1)}
    />
  );
}

function TickerRound({ hidden = false }) {
  return (
    <div className="tk-round" aria-hidden={hidden}>
      {BRANCHES.map((b) => (
        <div className="tk-group" key={b.id} style={{ "--c": b.color }}>
          <span className="tk-branch">
            <span className="tk-branch-dot" /> {b.label}
          </span>
          {b.companies.map((c) => (
            <span className="tk-chip" key={c.name} title={`${c.name} (${b.label})`}>
              <Logo name={c.name} domain={c.domain} src={c.logo} color={b.color} />
              <span className="tk-name">{c.name}</span>
            </span>
          ))}
          <span className="tk-sep" aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}

/* ==========================================================================
   OFFICIAL SVSU UNIVERSITY & POLYTECHNIC BRAND LOCKUP
   ========================================================================== */
function BrandLockup({ className = "" }) {
  return (
    <div className={`brand-lockup ${className}`.trim()}>
      <img
        src={assetUrl("/svsu-seal-official.png")}
        alt="Swami Vivekanand Subharti University"
        className="brand-crest-img"
      />
      <div className="brand-text-block">
        <span className="brand-title">Subharti Polytechnic</span>
        <span className="brand-subtitle">Swami Vivekanand Subharti University</span>
      </div>
    </div>
  );
}

function NavAvatar({ user }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const initials = (user?.fullName || "U").charAt(0).toUpperCase();
  const isFailed = Boolean(user?.avatarUrl && failedUrl === user.avatarUrl);

  if (user?.avatarUrl && !isFailed) {
    return (
      <img
        src={user.avatarUrl}
        alt={user.fullName || "User"}
        className="nav-avatar-img"
        onError={() => setFailedUrl(user.avatarUrl)}
      />
    );
  }

  return <span className="nav-avatar-fallback">{initials}</span>;
}

/* ==========================================================================
   NAVBAR COMPONENT
   ========================================================================== */
export default function Navbar({ onNavigate, activePage }) {
  const [scrolled, setScrolled] = useState(() =>
    typeof window !== "undefined" ? window.scrollY > 30 : false
  );
  const [activeKey, setActiveKey] = useState(() =>
    activePage ? ROUTE_TO_GROUP[activePage] || "home" : "home"
  );
  const [openMenu, setOpenMenu] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState({});
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(() => authApi.getCurrentUser());

  const navShellRef = useRef(null);
  const userDropdownRef = useRef(null);
  const closeTimerRef = useRef(null);
  const { theme, toggleTheme } = useTheme();

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const canHoverDesktop = () =>
    typeof window !== "undefined" &&
    window.innerWidth > 1080 &&
    window.matchMedia?.("(hover: hover) and (pointer: fine)")?.matches;

  const handleGroupMouseEnter = (key) => {
    if (!canHoverDesktop()) return;
    clearCloseTimer();
    setOpenMenu(key);
  };

  const handleGroupMouseLeave = () => {
    if (!canHoverDesktop()) return;
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setOpenMenu(null);
    }, 150);
  };

  // Cleanup timer on unmount
  useEffect(() => () => clearCloseTimer(), []);

  // Outside click & Escape handling
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navShellRef.current && !navShellRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(e.target)) {
        setUserDropdownOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setUserDropdownOpen(false);
        setMobileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Keep auth in sync with backend session & auth events
  useEffect(() => {
    let cancelled = false;
    const handleAuthChange = (e) => {
      setCurrentUser(e?.detail !== undefined ? e.detail : authApi.getCurrentUser());
    };
    window.addEventListener("collegeos:auth", handleAuthChange);
    window.addEventListener("storage", handleAuthChange);

    if (authApi.getCurrentUser() || authApi.getToken?.()) {
      authApi.getMe().then((user) => {
        if (!cancelled) {
          setCurrentUser(user || null);
        }
      }).catch(() => {});
    }

    return () => {
      cancelled = true;
      window.removeEventListener("collegeos:auth", handleAuthChange);
      window.removeEventListener("storage", handleAuthChange);
    };
  }, []);

  // Scroll listener for compact floating state
  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          setScrolled(window.scrollY > 30);
          ticking = false;
        });
        ticking = true;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Sync active group when activePage changes
  useEffect(() => {
    if (activePage) {
      setActiveKey(ROUTE_TO_GROUP[activePage] || "home");
    }
  }, [activePage]);

  // Scroll spy on Homepage
  useEffect(() => {
    if (activePage) return;
    const getSections = () => ALL_SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean);
    let sections = getSections();

    const onScrollSpy = () => {
      if (!sections.length) sections = getSections();
      const scrollPos = window.scrollY + 140;
      for (let i = sections.length - 1; i >= 0; i--) {
        const s = sections[i];
        if (s && s.offsetTop <= scrollPos) {
          setActiveKey(SECTION_TO_GROUP[s.id] || "home");
          break;
        }
      }
    };

    window.addEventListener("scroll", onScrollSpy, { passive: true });
    const t = setTimeout(onScrollSpy, 150);
    return () => {
      window.removeEventListener("scroll", onScrollSpy);
      clearTimeout(t);
    };
  }, [activePage]);

  const nav = (route) => {
    clearCloseTimer();
    setOpenMenu(null);
    setMobileOpen(false);
    setUserDropdownOpen(false);
    if (onNavigate) {
      onNavigate(route);
    } else {
      window.location.hash = `#/${route.replace(/^\//, "")}`;
    }
  };

  const handleItemAction = (item) => (e) => {
    if (e) e.preventDefault();
    clearCloseTimer();
    setOpenMenu(null);
    setMobileOpen(false);

    if (item.type === "route") {
      nav(item.route);
      return;
    }

    const id = item.id;
    const el = document.getElementById(id);
    if (el) {
      const navOffset = 88;
      const top = el.getBoundingClientRect().top + window.pageYOffset - navOffset;
      window.scrollTo({ top: id === "home" ? 0 : top, behavior: "smooth" });
      setActiveKey(SECTION_TO_GROUP[id] || "home");
      window.history.replaceState(null, "", id === "home" ? "#/" : `#${id}`);
    } else {
      nav("home");
      if (id !== "home") {
        setTimeout(() => {
          const target = document.getElementById(id);
          if (target) {
            const top = target.getBoundingClientRect().top + window.pageYOffset - 88;
            window.scrollTo({ top, behavior: "smooth" });
          }
        }, 120);
      }
    }
  };

  const handleTriggerKeyDown = (key, e) => {
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpenMenu((prev) => (prev === key && e.key !== "ArrowDown" ? null : key));
    } else if (e.key === "Escape") {
      setOpenMenu(null);
    }
  };

  const toggleMobileGroup = (key) => {
    setMobileExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSignOut = () => {
    authApi.logout();
    setCurrentUser(null);
    setMobileOpen(false);
    nav("home");
  };

  const renderMegaMenu = (menuData) => (
    <div
      className="mega-menu-panel"
      role="menu"
      aria-label={`${menuData.label} mega menu`}
      onMouseEnter={clearCloseTimer}
      onMouseLeave={handleGroupMouseLeave}
    >
      <div className="mega-menu-grid">
        {menuData.columns.map((col) => (
          <div key={col.heading} className="mega-col">
            <div className="mega-col-heading">{col.heading}</div>
            <div className="mega-col-list">
              {col.items.map((sub) => {
                const Icon = sub.icon;
                const isSubActive = sub.type === "route" && activePage === sub.route;
                return (
                  <a
                    key={sub.label}
                    href={sub.type === "route" ? `#/${sub.route}` : `#${sub.id}`}
                    role="menuitem"
                    className={`mega-item-link ${isSubActive ? "active" : ""}`}
                    onClick={handleItemAction(sub)}
                  >
                    <span className="mega-item-icon">
                      <Icon size={15} />
                    </span>
                    <span className="mega-item-text">
                      <span className="mega-item-title">{sub.label}</span>
                      {sub.desc && <span className="mega-item-desc">{sub.desc}</span>}
                    </span>
                  </a>
                );
              })}
            </div>
          </div>
        ))}

        {/* Column 3 — Featured Visual Panel */}
        <div className="mega-featured-card">
          <div className="mega-featured-img-wrap">
            <img
              src={assetUrl(menuData.featured.image)}
              alt={menuData.featured.imageAlt}
              className="mega-featured-img"
              loading="lazy"
            />
          </div>
          <div className="mega-featured-body">
            <div className="mega-featured-heading">{menuData.featured.heading}</div>
            <p className="mega-featured-desc">{menuData.featured.description}</p>
            <a
              href={
                menuData.featured.action.type === "route"
                  ? `#/${menuData.featured.action.route}`
                  : `#${menuData.featured.action.id}`
              }
              role="menuitem"
              className="mega-featured-cta"
              onClick={handleItemAction(menuData.featured.action)}
            >
              <span>{menuData.featured.ctaLabel}</span>
              <ArrowRight size={13} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <header className={`nav-wrap ${scrolled ? "is-scrolled" : ""}`}>
      {/* ───────────── 1. SLIM PLACEMENT TICKER ───────────── */}
      <div className="ticker" aria-label="Recent campus placements">
        <div className="tk-label">
          <Briefcase size={12} />
          <span>Placements</span>
          <span className="tk-live-dot" />
        </div>

        <div className="tk-viewport">
          <div className="tk-track" style={{ "--tk-dur": `${TICKER_SECONDS}s` }}>
            <TickerRound />
            <TickerRound hidden />
          </div>
        </div>

        <a
          href="#placements"
          onClick={handleItemAction({ type: "section", id: "placements" })}
          className="tk-cta"
        >
          <span>Placement Cell</span>
          <ArrowRight size={11} />
        </a>
      </div>

      {/* ───────────── 2. WHITE ROUNDED FLOATING NAVIGATION BAR ───────────── */}
      <div className="nav-shell" ref={navShellRef}>
        <nav className="nav" aria-label="Main navigation">
          {/* Official Brand Lockup */}
          <a
            href="#/"
            className="nav-brand"
            onClick={handleItemAction({ type: "section", id: "home" })}
            aria-label="Subharti Polytechnic Home"
          >
            <BrandLockup />
          </a>

          {/* Center Navigation Links & Hover Mega Menus */}
          <ul className="nav-links">
            <li>
              <a
                href="#/"
                onClick={handleItemAction({ type: "section", id: "home" })}
                className={`nav-link-item ${activeKey === "home" ? "active" : ""}`}
              >
                Home
              </a>
            </li>

            <li>
              <a
                href="#about"
                onClick={handleItemAction({ type: "section", id: "about" })}
                className={`nav-link-item ${activeKey === "about" ? "active" : ""}`}
              >
                About
              </a>
            </li>

            {/* ACADEMICS MEGA MENU */}
            <li
              className={`nav-dd-anchor ${openMenu === "academics" ? "is-open" : ""}`}
              onMouseEnter={() => handleGroupMouseEnter("academics")}
              onMouseLeave={handleGroupMouseLeave}
            >
              <button
                type="button"
                className={`nav-link-item nav-dd-trigger ${activeKey === "academics" ? "active" : ""} ${openMenu === "academics" ? "dd-open" : ""}`}
                aria-expanded={openMenu === "academics"}
                aria-haspopup="true"
                onClick={() => setOpenMenu((p) => (p === "academics" ? null : "academics"))}
                onKeyDown={(e) => handleTriggerKeyDown("academics", e)}
              >
                <span>Academics</span>
                <ChevronDown size={13} className={`nav-dd-chevron ${openMenu === "academics" ? "open" : ""}`} />
              </button>

              {openMenu === "academics" && renderMegaMenu(ACADEMICS_MENU)}
            </li>

            {/* CAMPUS MEGA MENU */}
            <li
              className={`nav-dd-anchor ${openMenu === "campus" ? "is-open" : ""}`}
              onMouseEnter={() => handleGroupMouseEnter("campus")}
              onMouseLeave={handleGroupMouseLeave}
            >
              <button
                type="button"
                className={`nav-link-item nav-dd-trigger ${activeKey === "campus" ? "active" : ""} ${openMenu === "campus" ? "dd-open" : ""}`}
                aria-expanded={openMenu === "campus"}
                aria-haspopup="true"
                onClick={() => setOpenMenu((p) => (p === "campus" ? null : "campus"))}
                onKeyDown={(e) => handleTriggerKeyDown("campus", e)}
              >
                <span>Campus</span>
                <ChevronDown size={13} className={`nav-dd-chevron ${openMenu === "campus" ? "open" : ""}`} />
              </button>

              {openMenu === "campus" && renderMegaMenu(CAMPUS_MENU)}
            </li>

            <li>
              <a
                href="#placements"
                onClick={handleItemAction({ type: "section", id: "placements" })}
                className={`nav-link-item ${activeKey === "placements" ? "active" : ""}`}
              >
                Placements
              </a>
            </li>

            {/* MORE COMPACT DROPDOWN */}
            <li
              className={`nav-dd-anchor nav-dd-compact-anchor ${openMenu === "more" ? "is-open" : ""}`}
              onMouseEnter={() => handleGroupMouseEnter("more")}
              onMouseLeave={handleGroupMouseLeave}
            >
              <button
                type="button"
                className={`nav-link-item nav-dd-trigger ${activeKey === "more" ? "active" : ""} ${openMenu === "more" ? "dd-open" : ""}`}
                aria-expanded={openMenu === "more"}
                aria-haspopup="true"
                onClick={() => setOpenMenu((p) => (p === "more" ? null : "more"))}
                onKeyDown={(e) => handleTriggerKeyDown("more", e)}
              >
                <span>More</span>
                <ChevronDown size={13} className={`nav-dd-chevron ${openMenu === "more" ? "open" : ""}`} />
              </button>

              {openMenu === "more" && (
                <div
                  className="compact-dropdown-menu"
                  role="menu"
                  aria-label="More navigation menu"
                  onMouseEnter={clearCloseTimer}
                  onMouseLeave={handleGroupMouseLeave}
                >
                  <div className="compact-dd-heading">{MORE_MENU.heading}</div>
                  <div className="compact-dd-list">
                    {MORE_MENU.items.map((sub) => {
                      const Icon = sub.icon;
                      const isSubActive = sub.type === "route" && activePage === sub.route;
                      return (
                        <a
                          key={sub.label}
                          href={sub.type === "route" ? `#/${sub.route}` : `#${sub.id}`}
                          role="menuitem"
                          className={`compact-dd-link ${isSubActive ? "active" : ""}`}
                          onClick={handleItemAction(sub)}
                        >
                          <span className="compact-dd-left">
                            <Icon size={14} className="compact-dd-icon" />
                            <span>{sub.label}</span>
                          </span>
                          <ChevronRight size={13} className="compact-dd-arrow" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </li>
          </ul>

          {/* Right Controls: Theme Toggle, Login/User, Green Apply Now CTA */}
          <div className="nav-actions">
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={toggleTheme}
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
              <span className="theme-toggle-text">{theme === "dark" ? "Light" : "Dark"}</span>
            </button>

            {currentUser ? (
              <div className="nav-user-dropdown-anchor" ref={userDropdownRef}>
                <button
                  type="button"
                  className={`nav-avatar-trigger-btn ${userDropdownOpen ? "active" : ""}`}
                  onClick={() => setUserDropdownOpen((o) => !o)}
                  title={`Account: ${currentUser.fullName || "User"}`}
                  aria-expanded={userDropdownOpen}
                >
                  <NavAvatar user={currentUser} />
                  <span className="nav-avatar-online-dot" />
                  <ChevronDown size={13} className={`nav-avatar-chevron ${userDropdownOpen ? "open" : ""}`} />
                </button>

                {userDropdownOpen && (
                  <div className="nav-profile-dropdown-card">
                    <div className="dropdown-user-header">
                      <NavAvatar user={currentUser} />
                      <div className="dropdown-user-details">
                        <strong className="dropdown-user-name">{currentUser.fullName || "Scholar"}</strong>
                        <span className="dropdown-user-email">{currentUser.email || "student@subharti.org"}</span>
                        <span className="dropdown-user-role-chip">
                          <ShieldCheck size={11} />
                          <span>
                            {currentUser.role === "teacher"
                              ? "Faculty Member"
                              : currentUser.role === "principal"
                              ? "Principal"
                              : currentUser.role === "hod"
                              ? "Head of Department"
                              : currentUser.role === "coordinator"
                              ? "Academic Coordinator"
                              : currentUser.role === "admin"
                              ? "System Administrator"
                              : "Verified Student"}
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="dropdown-menu-sep" />

                    <div className="dropdown-menu-actions">
                      <button
                        type="button"
                        className="dropdown-menu-link"
                        onClick={() => nav("dashboard")}
                      >
                        <LayoutDashboard size={15} />
                        <span>Executive Dashboard</span>
                      </button>

                      <button
                        type="button"
                        className="dropdown-menu-link"
                        onClick={() => nav("profile")}
                      >
                        <User size={15} />
                        <span>My Profile</span>
                      </button>
                    </div>

                    <div className="dropdown-menu-sep" />

                    <button
                      type="button"
                      className="dropdown-menu-link dropdown-logout-action"
                      onClick={handleSignOut}
                    >
                      <LogOut size={15} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className="nav-btn nav-btn-ghost"
                  onClick={() => nav("login")}
                >
                  <LogIn size={14} />
                  <span>Login</span>
                </button>
                <button
                  type="button"
                  className="nav-btn nav-btn-primary"
                  onClick={() => nav("register")}
                >
                  <span>Apply Now</span>
                  <ArrowRight size={14} />
                </button>
              </>
            )}

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              className={`nav-burger ${mobileOpen ? "open" : ""}`}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((o) => !o)}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </nav>
      </div>

      {/* ───────────── MOBILE SLIDE-OUT DRAWER ───────────── */}
      <div className={`nav-scrim ${mobileOpen ? "show" : ""}`} onClick={() => setMobileOpen(false)} />
      <aside className={`nav-drawer ${mobileOpen ? "show" : ""}`} aria-hidden={!mobileOpen}>
        <div className="nav-drawer-header">
          <BrandLockup />
          <button
            type="button"
            className="nav-drawer-close"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <ul className="drawer-links">
          <li>
            <a
              href="#/"
              onClick={handleItemAction({ type: "section", id: "home" })}
              className={activeKey === "home" ? "active" : ""}
            >
              <span>Home</span>
              <ArrowRight size={14} />
            </a>
          </li>

          <li>
            <a
              href="#about"
              onClick={handleItemAction({ type: "section", id: "about" })}
              className={activeKey === "about" ? "active" : ""}
            >
              <span>About</span>
              <ArrowRight size={14} />
            </a>
          </li>

          {/* Mobile Accordion: Academics */}
          <li className="drawer-acc-group">
            <button
              type="button"
              className={`drawer-acc-trigger ${activeKey === "academics" ? "active" : ""}`}
              aria-expanded={Boolean(mobileExpanded.academics)}
              onClick={() => toggleMobileGroup("academics")}
            >
              <span>Academics</span>
              <ChevronDown size={15} className={`drawer-acc-chevron ${mobileExpanded.academics ? "open" : ""}`} />
            </button>
            {mobileExpanded.academics && (
              <div className="drawer-acc-body">
                {ACADEMICS_MENU.columns.map((col) => (
                  <div key={col.heading} className="drawer-sub-section">
                    <div className="drawer-sub-heading">{col.heading}</div>
                    {col.items.map((sub) => (
                      <a
                        key={sub.label}
                        href={sub.type === "route" ? `#/${sub.route}` : `#${sub.id}`}
                        className="drawer-sub-link"
                        onClick={handleItemAction(sub)}
                      >
                        <span>{sub.label}</span>
                        <ChevronRight size={13} />
                      </a>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </li>

          {/* Mobile Accordion: Campus */}
          <li className="drawer-acc-group">
            <button
              type="button"
              className={`drawer-acc-trigger ${activeKey === "campus" ? "active" : ""}`}
              aria-expanded={Boolean(mobileExpanded.campus)}
              onClick={() => toggleMobileGroup("campus")}
            >
              <span>Campus</span>
              <ChevronDown size={15} className={`drawer-acc-chevron ${mobileExpanded.campus ? "open" : ""}`} />
            </button>
            {mobileExpanded.campus && (
              <div className="drawer-acc-body">
                {CAMPUS_MENU.columns.map((col) => (
                  <div key={col.heading} className="drawer-sub-section">
                    <div className="drawer-sub-heading">{col.heading}</div>
                    {col.items.map((sub) => (
                      <a
                        key={sub.label}
                        href={sub.type === "route" ? `#/${sub.route}` : `#${sub.id}`}
                        className="drawer-sub-link"
                        onClick={handleItemAction(sub)}
                      >
                        <span>{sub.label}</span>
                        <ChevronRight size={13} />
                      </a>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </li>

          <li>
            <a
              href="#placements"
              onClick={handleItemAction({ type: "section", id: "placements" })}
              className={activeKey === "placements" ? "active" : ""}
            >
              <span>Placements</span>
              <ArrowRight size={14} />
            </a>
          </li>

          {/* Mobile Accordion: More */}
          <li className="drawer-acc-group">
            <button
              type="button"
              className={`drawer-acc-trigger ${activeKey === "more" ? "active" : ""}`}
              aria-expanded={Boolean(mobileExpanded.more)}
              onClick={() => toggleMobileGroup("more")}
            >
              <span>More</span>
              <ChevronDown size={15} className={`drawer-acc-chevron ${mobileExpanded.more ? "open" : ""}`} />
            </button>
            {mobileExpanded.more && (
              <div className="drawer-acc-body">
                {MORE_MENU.items.map((sub) => (
                  <a
                    key={sub.label}
                    href={sub.type === "route" ? `#/${sub.route}` : `#${sub.id}`}
                    className="drawer-sub-link"
                    onClick={handleItemAction(sub)}
                  >
                    <span>{sub.label}</span>
                    <ChevronRight size={13} />
                  </a>
                ))}
              </div>
            )}
          </li>
        </ul>

        <div className="nav-drawer-cta">
          {currentUser ? (
            <div className="drawer-user-box">
              <div className="drawer-user-identity">
                <NavAvatar user={currentUser} />
                <div className="drawer-user-meta">
                  <strong className="drawer-user-name">{currentUser.fullName || "Scholar"}</strong>
                  <span className="drawer-user-role-tag">
                    {currentUser.role === "teacher"
                      ? "Faculty Member"
                      : currentUser.role === "principal"
                      ? "Principal"
                      : currentUser.role === "hod"
                      ? "Head of Department"
                      : currentUser.role === "coordinator"
                      ? "Academic Coordinator"
                      : currentUser.role === "admin"
                      ? "System Administrator"
                      : "Verified Student"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="nav-btn nav-btn-primary w-full"
                onClick={() => nav("dashboard")}
              >
                <LayoutDashboard size={15} />
                <span>Open Dashboard</span>
              </button>
              <button
                type="button"
                className="nav-btn nav-btn-ghost w-full"
                onClick={() => nav("profile")}
              >
                <User size={15} />
                <span>My Profile</span>
              </button>
              <button
                type="button"
                className="nav-btn nav-btn-danger w-full"
                onClick={handleSignOut}
              >
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                className="nav-btn nav-btn-ghost w-full"
                onClick={() => nav("login")}
              >
                <LogIn size={15} />
                <span>Login to Portal</span>
              </button>
              <button
                type="button"
                className="nav-btn nav-btn-primary w-full"
                onClick={() => nav("register")}
              >
                <span>Apply Now</span>
                <ArrowRight size={15} />
              </button>
            </>
          )}
        </div>
      </aside>
    </header>
  );
}

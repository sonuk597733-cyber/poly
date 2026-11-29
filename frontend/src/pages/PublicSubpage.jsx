import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, Award, Building2, Check, CheckCircle, CheckCircle2,
  Clock, Compass, Cpu, Cog, Download, FileCheck, GraduationCap, Info,
  Radio, Send, ShieldCheck, Sparkles, Star, User, UserCheck, Users, X, Zap
} from "lucide-react";
import Navbar from "../components/Navbar";
import { useToast } from "../components/ui";
import {
  CAMPUS_HOTSPOTS,
  CURRICULUM_DATA,
  FACILITIES,
  FACULTY_MEMBERS,
  FEE_STRUCTURE,
  IMG,
  Img,
  SectionHeading,
  STEPS,
  STUDENT_CLUBS,
  useFill
} from "./Home";
import "./Home.css";

const PAGE_META = {
  curriculum: {
    badge: "ACADEMIC CURRICULUM",
    title: "6-Semester Engineering Syllabus",
  },
  "360-tour": {
    badge: "360° CAMPUS EXPLORER",
    title: "Virtual Campus & Laboratory Tour",
  },
  "life-labs": {
    badge: "LIFE & LABS",
    title: "Campus Infrastructure, Clubs & TechnoVision",
  },
  "fees-aid": {
    badge: "FEES & SCHOLARSHIPS",
    title: "Fee & Scholarship Calculator",
  },
  admissions: {
    badge: "ADMISSIONS 2026-27",
    title: "Eligibility & Admission Process",
  },
  "faculty-profiles": {
    badge: "ACADEMIC LEADERSHIP",
    title: "All Faculty & Research Mentors",
  },
};

export default function PublicSubpage({ page, onNavigate }) {
  const toast = useToast();
  const tlRef = useRef(null);
  const fill = useFill(tlRef);
  const currentYear = new Date().getFullYear();

  // Curriculum State
  const [curriculumBranch, setCurriculumBranch] = useState("cse");
  const [curriculumSem, setCurriculumSem] = useState(1);
  const [curriculumModal, setCurriculumModal] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(null);

  // 360 Campus Explorer State
  const [activeHotspot, setActiveHotspot] = useState(CAMPUS_HOTSPOTS[0]);
  const [hotspotFilter, setHotspotFilter] = useState("All");
  const [hotspot360Modal, setHotspot360Modal] = useState(false);

  // Fee Calculator State
  const [calcBranch, setCalcBranch] = useState("cse");
  const [calcTrack, setCalcTrack] = useState("regular");
  const [calcScore, setCalcScore] = useState(82);
  const [calcGirlWaiver, setCalcGirlWaiver] = useState(false);
  const [calcDefenseWaiver, setCalcDefenseWaiver] = useState(false);
  const [calcHostel, setCalcHostel] = useState("none");

  // Eligibility Checker State
  const [eligQual, setEligQual] = useState("10th");
  const [eligPercent, setEligPercent] = useState(68);
  const [eligMathMarks, setEligMathMarks] = useState(65);
  const [eligDomicile, setEligDomicile] = useState("UP");
  const [eligResult, setEligResult] = useState(null);

  // Faculty Mentorship Modal State
  const [facultyModal, setFacultyModal] = useState(false);
  const [selectedFaculty, setSelectedFaculty] = useState(null);

  // Admission Enquiry Modal State
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquirySuccess, setEnquirySuccess] = useState(false);
  const [enquiryData, setEnquiryData] = useState({
    name: "",
    phone: "",
    email: "",
    branch: "Computer Science & Engineering",
    score: "",
    query: ""
  });

  // Reveal all .poly-reveal elements on subpage mount / page change
  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = setTimeout(() => {
      document.querySelectorAll(".poly-reveal, .poly-reveal-stagger, .poly-reveal-scale").forEach((el) => {
        el.classList.add("is-revealed");
      });
    }, 60);
    return () => clearTimeout(t);
  }, [page]);

  const calculatedFee = useMemo(() => {
    const branchRates = FEE_STRUCTURE[calcTrack][calcBranch];
    const baseTuition = branchRates.tuition;
    const baseLab = branchRates.lab;
    const examFee = branchRates.exam;
    const devFee = branchRates.dev;

    let scholarshipPct = 0;
    let scholarshipLabel = "Affiliated Fee Structure";
    if (calcScore >= 90) {
      scholarshipPct = 100;
      scholarshipLabel = "President's 100% Tuition Gold Waiver";
    } else if (calcScore >= 80) {
      scholarshipPct = 50;
      scholarshipLabel = "Merit Excellence 50% Tuition Waiver";
    } else if (calcScore >= 70) {
      scholarshipPct = 25;
      scholarshipLabel = "Academic Merit 25% Tuition Waiver";
    }

    const tuitionDiscount = Math.round((baseTuition * scholarshipPct) / 100);
    const netTuition = baseTuition - tuitionDiscount;

    let specialWaiver = 0;
    if (calcGirlWaiver) specialWaiver += 5000;
    if (calcDefenseWaiver) specialWaiver += 8000;

    const hostelFee = FEE_STRUCTURE.hostelRates[calcHostel].fee;
    const grossAnnual = (baseTuition + baseLab + examFee + devFee) * 2 + hostelFee;
    const totalWaivers = (tuitionDiscount * 2) + specialWaiver;
    const netAnnual = Math.max(0, grossAnnual - totalWaivers);
    const perSemesterPayable = Math.round(netAnnual / 2);

    return {
      baseTuition,
      baseLab,
      examFee,
      devFee,
      scholarshipPct,
      scholarshipLabel,
      tuitionDiscount,
      netTuition,
      specialWaiver,
      hostelFee,
      grossAnnual,
      totalWaivers,
      netAnnual,
      perSemesterPayable
    };
  }, [calcBranch, calcTrack, calcScore, calcGirlWaiver, calcDefenseWaiver, calcHostel]);

  const handleCheckEligibility = () => {
    let eligible = false;
    let stream = "";
    let reason = "";

    if (eligQual === "10th") {
      if (eligPercent >= 35 && eligMathMarks >= 35) {
        eligible = true;
        stream = "3-Year Regular Diploma in Engineering (All Branches)";
        reason = "Meets AICTE & BTE UP standard requirement of passing Class 10th with Science & Mathematics.";
      } else {
        eligible = false;
        reason = "Minimum 35% marks required in Class 10th with Science and Mathematics.";
      }
    } else if (eligQual === "12th") {
      if (eligPercent >= 40) {
        eligible = true;
        stream = "Direct 2nd Year Lateral Entry (Semester 3 Admission)";
        reason = "Eligible for lateral entry under 12th PCM quota, saving 1 full academic year.";
      } else {
        eligible = false;
        reason = "Minimum 40% aggregate marks required in 12th PCM.";
      }
    } else if (eligQual === "iti") {
      if (eligPercent >= 50) {
        eligible = true;
        stream = "Direct 2nd Year Lateral Entry (Engineering Trade Specific)";
        reason = "Eligible for lateral entry based on approved 2-Year ITI Trade Certificate.";
      } else {
        eligible = false;
        reason = "Minimum 50% aggregate marks required in 2-Year ITI trade.";
      }
    }

    setEligResult({ eligible, stream, reason });
  };

  const handleEnquirySubmit = (e) => {
    e.preventDefault();
    setEnquirySuccess(true);
    setTimeout(() => {
      setEnquirySuccess(false);
      setEnquiryOpen(false);
      setEnquiryData({
        name: "",
        phone: "",
        email: "",
        branch: "Computer Science & Engineering",
        score: "",
        query: ""
      });
    }, 3200);
  };

  const meta = PAGE_META[page] || PAGE_META.curriculum;

  return (
    <div className="home-page-root is-ready" id="home-top">
      <Navbar onNavigate={onNavigate} activePage={page} />

      {/* Subpage Breadcrumb & Return Strip */}
      <div className="subpage-top-spacer" style={{ paddingTop: "118px" }}>
        <div className="home-content-wrapper" style={{ paddingTop: "12px", paddingBottom: "8px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
          <button
            type="button"
            className="btn-outline-royal"
            onClick={() => onNavigate("home")}
          >
            <ArrowLeft size={15} />
            <span>Back to Homepage</span>
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.85rem", opacity: 0.8 }}>
            <span>Home</span>
            <span>›</span>
            <strong>{meta.title}</strong>
          </div>
        </div>
      </div>

      {/* ====================================================================
          CURRICULUM PAGE: COMPLETE SEMESTER-WISE SYLLABUS
          ==================================================================== */}
      {page === "curriculum" && (
        <section id="curriculum" className="curriculum-roadmap-section poly-reveal is-revealed">
          <div className="home-content-wrapper">
            <SectionHeading
              badge="6-SEMESTER DIPLOMA SYLLABUS"
              title="Industry-Aligned Engineering Curriculum"
              subtitle="Explore our comprehensive course breakdown semester-by-semester across core theory, practical hands-on laboratories, and embedded industrial certifications."
              center
            />

            <div className="curriculum-controls-bar">
              <div className="curriculum-branch-tabs" role="tablist" aria-label="Branch curriculum tabs">
                {[
                  { id: "cse", label: "Computer Science (CSE)", icon: Cpu },
                  { id: "me", label: "Mechanical (ME)", icon: Cog },
                  { id: "ee", label: "Electrical (EE)", icon: Zap },
                  { id: "ce", label: "Civil (CE)", icon: Building2 },
                  { id: "ece", label: "Electronics (ECE)", icon: Radio }
                ].map((b) => {
                  const Icon = b.icon;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      role="tab"
                      aria-selected={curriculumBranch === b.id}
                      className={`curriculum-branch-btn ${curriculumBranch === b.id ? "active" : ""}`}
                      onClick={() => {
                        setCurriculumBranch(b.id);
                        setCurriculumSem(1);
                      }}
                    >
                      <Icon size={16} />
                      <span>{b.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="curriculum-sem-pills">
                {[1, 2, 3, 4, 5, 6].map((semNum) => (
                  <button
                    key={semNum}
                    type="button"
                    className={`sem-pill-btn ${curriculumSem === semNum ? "active" : ""}`}
                    onClick={() => setCurriculumSem(semNum)}
                  >
                    Semester 0{semNum}
                  </button>
                ))}
              </div>
            </div>

            {(() => {
              const branchData = CURRICULUM_DATA[curriculumBranch] || CURRICULUM_DATA.cse;
              const currentSemester = branchData.semesters.find((s) => s.sem === curriculumSem) || branchData.semesters[0];

              return (
                <>
                  <div className="semester-overview-card poly-reveal is-revealed">
                    <div>
                      <span className="sem-number-badge">Semester {currentSemester.sem} • {branchData.name}</span>
                      <h3 className="sem-title-heading">{currentSemester.title}</h3>
                    </div>

                    <div className="sem-overview-stats">
                      <div className="sem-stat-badge">
                        <GraduationCap size={16} className="text-cyan" />
                        <span><strong>{currentSemester.credits}</strong> Total Credits</span>
                      </div>
                      <div className="sem-stat-badge">
                        <Clock size={16} className="text-amber" />
                        <span><strong>{currentSemester.theoryHours}h</strong> Theory / <strong>{currentSemester.labHours}h</strong> Lab</span>
                      </div>
                      <div className="sem-cert-highlight">
                        <Sparkles size={16} className="text-amber" />
                        <span>{currentSemester.certBadge}</span>
                      </div>
                    </div>
                  </div>

                  <div className="curriculum-subjects-grid poly-reveal-stagger is-revealed">
                    {currentSemester.subjects.map((subj) => (
                      <article key={subj.code} className="subject-course-card">
                        <div className="subject-code-row">
                          <span className="sub-code-tag">{subj.code}</span>
                          <span className="sub-credits-pill">{subj.credits} Credits</span>
                          <span className="sub-type-badge">{subj.type}</span>
                        </div>
                        <h4 className="subject-course-title">{subj.title}</h4>
                        <p className="subject-topics-text">{subj.topics}</p>
                        <div className="subject-card-footer">
                          <button
                            type="button"
                            className="btn-view-syllabus"
                            onClick={() => {
                              setSelectedSubject(subj);
                              setCurriculumModal(true);
                            }}
                          >
                            <span>View Syllabus Specs</span>
                            <ArrowRight size={14} />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              );
            })()}

            <div className="curriculum-download-banner poly-reveal is-revealed">
              <div className="download-banner-info">
                <FileCheck size={32} className="text-royal flex-shrink-0" />
                <div>
                  <h4>Download Complete AICTE Engineering Syllabus PDF</h4>
                  <p>Includes grading rubrics, continuous evaluation scheme, laboratory journals, and recommended reference textbooks.</p>
                </div>
              </div>
              <button
                type="button"
                className="btn-primary-royal"
                onClick={() => toast.info(`Downloading AICTE curriculum booklet for ${curriculumBranch.toUpperCase()} Engineering...`, "Curriculum PDF")}
              >
                <Download size={16} />
                <span>Download Syllabus (PDF)</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ====================================================================
          360 TOUR PAGE: DETAILED 360° CAMPUS EXPLORER
          ==================================================================== */}
      {page === "360-tour" && (
        <section id="campus-tour-360" className="campus-interactive-map-section poly-reveal is-revealed">
          <div className="home-content-wrapper">
            <SectionHeading
              badge="VIRTUAL CAMPUS EXPLORER"
              title="360° Interactive Campus & Laboratory Tour"
              subtitle="Click on any glowing beacon across our campus blueprint to explore our industrial machine shops, high-performance computing centers, and athletics grounds in full 360° view."
              center
            />

            <div className="hotspot-filter-pills" role="tablist" aria-label="Campus hotspots category filter">
              {["All", "Academic", "Lab", "Workshop", "Amenities"].map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`hotspot-cat-btn ${hotspotFilter === f ? "active" : ""}`}
                  onClick={() => setHotspotFilter(f)}
                >
                  {f === "All" ? "All Campus Zones" : `${f} Facilities`}
                </button>
              ))}
            </div>

            <div className="interactive-campus-stage">
              <div className="campus-blueprint-map-frame">
                <Img
                  src="/subharti-polytechnic-main-building.jpg"
                  alt="Subharti Polytechnic Campus Aerial Blueprint"
                  className="campus-aerial-bg"
                />
                <div className="map-grid-overlay" />

                {CAMPUS_HOTSPOTS.filter(
                  (h) => hotspotFilter === "All" || h.category === hotspotFilter
                ).map((h) => {
                  const isActive = activeHotspot.id === h.id;
                  return (
                    <div
                      key={h.id}
                      className={`map-beacon-pin ${isActive ? "active" : ""}`}
                      style={{ left: `${h.x}%`, top: `${h.y}%` }}
                      onClick={() => setActiveHotspot(h)}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select ${h.name}`}
                    >
                      <div className="beacon-radar-ring" />
                      <div className="beacon-core-dot" />
                      <span className="beacon-label-tooltip">{h.name}</span>
                    </div>
                  );
                })}
              </div>

              <div className="hotspot-details-panel">
                <div className="hotspot-photo-frame">
                  <Img
                    src={activeHotspot.image}
                    alt={activeHotspot.name}
                    className="hotspot-hero-img"
                  />
                  <span className="hotspot-badge-tag">{activeHotspot.badge}</span>
                  <span className="hotspot-category-tag">{activeHotspot.category}</span>
                </div>

                <div className="hotspot-content-body">
                  <h3 className="hotspot-card-title">{activeHotspot.name}</h3>
                  <p className="hotspot-card-description">{activeHotspot.description}</p>

                  <div className="hotspot-specs-list">
                    {activeHotspot.specs.map((spec, i) => (
                      <div key={i} className="spec-check-item">
                        <CheckCircle2 size={14} className="text-royal flex-shrink-0" />
                        <span>{spec}</span>
                      </div>
                    ))}
                  </div>

                  <div className="hotspot-meta-footer">
                    <div className="meta-pair">
                      <User size={14} className="text-royal flex-shrink-0" />
                      <span>In-Charge: <strong>{activeHotspot.inCharge}</strong></span>
                    </div>
                    <div className="meta-pair">
                      <Clock size={14} className="text-amber flex-shrink-0" />
                      <span>Lab Timings: <strong>{activeHotspot.hours}</strong></span>
                    </div>
                  </div>

                  <div className="hotspot-action-buttons">
                    <button
                      type="button"
                      className="btn-primary-royal"
                      style={{ flex: 1 }}
                      onClick={() => setHotspot360Modal(true)}
                    >
                      <Compass size={16} />
                      <span>Launch 360° Panorama</span>
                    </button>
                    <button
                      type="button"
                      className="btn-outline-royal"
                      onClick={() => setEnquiryOpen(true)}
                    >
                      <span>Book Visit</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ====================================================================
          LIFE & LABS PAGE: FACILITIES + DETAILED CLUBS & SCHEDULES
          ==================================================================== */}
      {page === "life-labs" && (
        <>
          <section id="facilities" className="infrastructure-facilities-section">
            <div className="home-content-wrapper">
              <SectionHeading
                badge="CAMPUS INFRASTRUCTURE"
                title="Spaces Engineered for Innovation"
                subtitle="Our modern campus provides state-of-the-art laboratories, industrial workshops, and collaborative athletic facilities that foster rigorous learning."
                center
              />

              <div className="facilities-bento-grid poly-reveal-stagger is-revealed">
                {FACILITIES.map((fac, idx) => {
                  const Icon = fac.icon;
                  return (
                    <div key={idx} className={`facility-bento-tile tile-${idx + 1}`}>
                      <div className="facility-photo-wrap">
                        <Img src={IMG[fac.key]} alt={fac.title} className="facility-bg-img" />
                        <div className="facility-photo-gradient" />
                        <span className="facility-spec-pill">{fac.spec}</span>
                      </div>

                      <div className="facility-caption-box">
                        <div className="facility-icon-pill">
                          <Icon size={18} />
                        </div>
                        <div>
                          <h4 className="facility-title">{fac.title}</h4>
                          <p className="facility-desc">{fac.desc}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section id="clubs" className="student-societies-clubs-section poly-reveal is-revealed">
            <div className="home-content-wrapper">
              <div className="tech-fest-hero-banner poly-reveal is-revealed">
                <div>
                  <span className="fest-edition-pill">ANNUAL STATE TECHNICAL SYMPOSIUM</span>
                  <h3 className="fest-title">TechnoVision 2026</h3>
                  <p className="fest-desc">
                    Western Uttar Pradesh's largest student technology fest featuring Autonomous RoboWars, 24-Hour Code-Jam, Drone Racing, Model CAD Expo, and ₹ 2,00,000 in cash prizes.
                  </p>
                  <div className="fest-countdown-row">
                    <div className="time-block">
                      <span className="time-val">18</span>
                      <span className="time-lbl">Days</span>
                    </div>
                    <div className="time-block">
                      <span className="time-val">09</span>
                      <span className="time-lbl">Hours</span>
                    </div>
                    <div className="time-block">
                      <span className="time-val">42</span>
                      <span className="time-lbl">Mins</span>
                    </div>
                    <div className="time-block">
                      <span className="time-val">15</span>
                      <span className="time-lbl">Secs</span>
                    </div>
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    className="btn-white-solid"
                    onClick={() => toast.info("TechnoVision 2026 & RoboWars registration desk is open via Admissions.", "Event Registration")}
                  >
                    <Sparkles size={16} className="text-amber" />
                    <span>Register for Events & RoboWars</span>
                  </button>
                </div>
              </div>

              <SectionHeading
                badge="CAMPUS CLUBS & CO-CURRICULAR"
                title="Thriving Student Societies & Technical Wings"
                subtitle="Engage in peer-led hackathons, automotive kart testing, drone engineering, and clean green energy audits outside the classroom."
                center
              />

              <div className="student-clubs-grid poly-reveal-stagger is-revealed">
                {STUDENT_CLUBS.map((club) => (
                  <article key={club.id} className="club-society-card">
                    <div className="club-card-header">
                      <span className="club-dept-pill">{club.dept}</span>
                      <span className="club-members-count">
                        <Users size={13} /> {club.members}+
                      </span>
                    </div>
                    <h4 className="club-name">{club.name}</h4>
                    <p className="club-motto">"{club.motto}"</p>

                    <div className="club-highlights-list">
                      {club.highlights.map((h, i) => (
                        <div key={i} className="club-highlight-item">
                          <CheckCircle2 size={12} className="text-royal flex-shrink-0" />
                          <span>{h}</span>
                        </div>
                      ))}
                    </div>

                    <div className="club-meeting-info">
                      <Clock size={12} />
                      <span>{club.meetingTime}</span>
                    </div>

                    <div className="club-card-footer">
                      <span className="lead-tag">Lead: <strong>{club.lead}</strong></span>
                      <button
                        type="button"
                        className="btn-join-club"
                        onClick={() => toast.success(`Registration request for ${club.name} received!`, "Club Registration")}
                      >
                        <span>Join Club</span>
                        <ArrowRight size={12} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      {/* ====================================================================
          FEES & AID PAGE: COMPLETE FEE & SCHOLARSHIP CALCULATOR
          ==================================================================== */}
      {page === "fees-aid" && (
        <section id="fee-calculator" className="fee-scholarship-calculator-section poly-reveal is-revealed">
          <div className="home-content-wrapper">
            <SectionHeading
              badge="TRANSPARENT TUITION ESTIMATOR"
              title="Interactive Fee & Scholarship Calculator"
              subtitle="Calculate your exact net tuition fee including academic merit waivers, girl student scholarships, wards of defense benefits, and optional hostel accommodations."
              center
            />

            <div className="fee-calculator-card-stage">
              <div className="calculator-controls-panel">
                <h3 className="calc-subheading">Configure Your Enrollment Details</h3>

                <div className="calc-form-group">
                  <label className="calc-label">Admission Category:</label>
                  <div className="track-radio-group">
                    <button
                      type="button"
                      className={`track-toggle-btn ${calcTrack === "regular" ? "active" : ""}`}
                      onClick={() => setCalcTrack("regular")}
                    >
                      <strong>3-Year Regular Diploma</strong>
                      <span>After 10th Standard (Sem 1 Admission)</span>
                    </button>
                    <button
                      type="button"
                      className={`track-toggle-btn ${calcTrack === "lateral" ? "active" : ""}`}
                      onClick={() => setCalcTrack("lateral")}
                    >
                      <strong>Direct 2nd Year Lateral Entry</strong>
                      <span>After 12th PCM / 2-Yr ITI (Sem 3 Admission)</span>
                    </button>
                  </div>
                </div>

                <div className="calc-form-group">
                  <label className="calc-label">Choose Engineering Branch:</label>
                  <div className="calc-branch-pills">
                    {[
                      { id: "cse", code: "CSE", name: "Computer Science" },
                      { id: "me", code: "ME", name: "Mechanical" },
                      { id: "ee", code: "EE", name: "Electrical" },
                      { id: "ce", code: "CE", name: "Civil" },
                      { id: "ece", code: "ECE", name: "Electronics" }
                    ].map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        className={`calc-branch-btn ${calcBranch === b.id ? "active" : ""}`}
                        onClick={() => setCalcBranch(b.id)}
                      >
                        <span className="branch-key-code">{b.code}</span>
                        <span className="branch-key-name">{b.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="calc-form-group">
                  <div className="slider-header-row">
                    <label className="calc-label" style={{ marginBottom: 0 }}>
                      10th / 12th / ITI Aggregate Marks:
                    </label>
                    <span className="score-live-val">{calcScore}%</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="100"
                    value={calcScore}
                    onChange={(e) => setCalcScore(Number(e.target.value))}
                    className="calc-range-slider"
                  />
                  <div className="slider-tiers-row">
                    <span className={calcScore < 70 ? "active-tier" : ""}>Affiliated Standard</span>
                    <span className={calcScore >= 70 && calcScore < 80 ? "active-tier" : ""}>25% Waiver (70%+)</span>
                    <span className={calcScore >= 80 && calcScore < 90 ? "active-tier" : ""}>50% Waiver (80%+)</span>
                    <span className={calcScore >= 90 ? "active-tier gold" : ""}>100% Tuition Gold (90%+)</span>
                  </div>
                </div>

                <div className="calc-form-group">
                  <label className="calc-label">Special Institutional Concessions:</label>
                  <div className="concessions-checkboxes-stack">
                    <label className="concession-check-row">
                      <input
                        type="checkbox"
                        checked={calcGirlWaiver}
                        onChange={(e) => setCalcGirlWaiver(e.target.checked)}
                      />
                      <span>Beti Bachao Beti Padhao — Girl Student Concession (₹5,000/Yr)</span>
                    </label>
                    <label className="concession-check-row">
                      <input
                        type="checkbox"
                        checked={calcDefenseWaiver}
                        onChange={(e) => setCalcDefenseWaiver(e.target.checked)}
                      />
                      <span>Veer Parivar — Wards of Armed Forces / Ex-Servicemen (₹8,000/Yr)</span>
                    </label>
                  </div>
                </div>

                <div className="calc-form-group">
                  <label className="calc-label">Residential Accommodation Option:</label>
                  <div className="hostel-options-stack">
                    {Object.entries(FEE_STRUCTURE.hostelRates).map(([k, v]) => (
                      <div
                        key={k}
                        className={`hostel-radio-card ${calcHostel === k ? "selected" : ""}`}
                        onClick={() => setCalcHostel(k)}
                        role="button"
                        tabIndex={0}
                      >
                        <div className="hostel-opt-content">
                          <strong>{v.title}</strong>
                          <span>{v.fee === 0 ? "₹ 0 (Day Scholar)" : `₹ ${v.fee.toLocaleString("en-IN")}/Year`}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="computed-fee-receipt-card">
                <span className="receipt-badge">ESTIMATED ANNUAL STATEMENT</span>
                <h4 className="receipt-branch-name">{FEE_STRUCTURE[calcTrack][calcBranch].title}</h4>
                <span className="receipt-track-name">
                  {calcTrack === "regular" ? "3-Year Regular Diploma (6 Semesters)" : "2-Year Lateral Entry (4 Semesters)"}
                </span>

                <div className="receipt-line-items">
                  <div className="receipt-line">
                    <span>Semester Base Tuition (×2):</span>
                    <strong>₹ {(calculatedFee.baseTuition * 2).toLocaleString("en-IN")}</strong>
                  </div>
                  <div className="receipt-line">
                    <span>Laboratory &amp; Workshop Facility Fee:</span>
                    <strong>₹ {(calculatedFee.baseLab * 2).toLocaleString("en-IN")}</strong>
                  </div>
                  <div className="receipt-line">
                    <span>University Examination &amp; Development:</span>
                    <strong>₹ {((calculatedFee.examFee + calculatedFee.devFee) * 2).toLocaleString("en-IN")}</strong>
                  </div>
                  {calculatedFee.hostelFee > 0 && (
                    <div className="receipt-line">
                      <span>Hostel &amp; Food Mess (Annual):</span>
                      <strong>₹ {calculatedFee.hostelFee.toLocaleString("en-IN")}</strong>
                    </div>
                  )}
                </div>

                {calculatedFee.totalWaivers > 0 && (
                  <div className="scholarship-callout-row">
                    <div className="scholarship-tag-name">
                      <Sparkles size={16} className="text-amber flex-shrink-0" />
                      <span>{calculatedFee.scholarshipLabel}</span>
                    </div>
                    <strong className="scholarship-discount-amt">
                      - ₹ {calculatedFee.totalWaivers.toLocaleString("en-IN")}
                    </strong>
                  </div>
                )}

                <div className="receipt-total-block">
                  <div className="total-net-row">
                    <span>Net Annual Payable:</span>
                    <strong className="net-annual-amt">
                      ₹ {calculatedFee.netAnnual.toLocaleString("en-IN")}
                    </strong>
                  </div>
                  <div className="semester-install-row">
                    <span>Payable in 2 Installments:</span>
                    <strong className="per-sem-amt">
                      ₹ {calculatedFee.perSemesterPayable.toLocaleString("en-IN")} / Semester
                    </strong>
                  </div>
                </div>

                <div className="receipt-actions">
                  <button
                    type="button"
                    className="btn-primary-royal"
                    onClick={() => {
                      toast.success(`Scholarship code SUBHARTI-MERIT-${calcScore} applied!`, "Merit Scholarship");
                      onNavigate("admissions");
                    }}
                  >
                    <Award size={16} />
                    <span>Lock Scholarship &amp; Apply Now</span>
                  </button>
                  <button
                    type="button"
                    className="btn-secondary-glass"
                    onClick={() => toast.info("Institutional fee schedule PDF prepared for download.", "Fee Schedule")}
                  >
                    <Download size={14} />
                    <span>Download Fee Breakdown (PDF)</span>
                  </button>
                </div>

                <p className="fee-disclaimer-note">
                  * Note: Fee includes university examination registration and library privileges. Caution deposit (₹5,000) is one-time refundable upon program completion.
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ====================================================================
          ADMISSIONS PAGE: ELIGIBILITY CALCULATOR + FULL 4-PHASE PROCESS
          ==================================================================== */}
      {page === "admissions" && (
        <>
          <section id="eligibility" className="eligibility-wizard-section poly-reveal is-revealed">
            <div className="home-content-wrapper">
              <SectionHeading
                badge="INSTANT QUALIFICATION CHECK"
                title="Admission Eligibility & Lateral Entry Evaluator"
                subtitle="Enter your qualifying examination marks to instantly confirm whether you meet the AICTE, BTE UP, and SVSU eligibility criteria for regular diploma or direct second-year lateral entry."
                center
              />

              <div className="eligibility-wizard-box">
                <div className="wizard-inputs-grid">
                  <div className="wizard-field-item">
                    <label className="wizard-field-label">Qualifying Examination:</label>
                    <select
                      value={eligQual}
                      onChange={(e) => setEligQual(e.target.value)}
                      className="wizard-select-control"
                    >
                      <option value="10th">Class 10th (High School)</option>
                      <option value="12th">Class 12th PCM (Intermediate)</option>
                      <option value="iti">2-Year ITI Trade Certificate</option>
                    </select>
                  </div>

                  <div className="wizard-field-item">
                    <label className="wizard-field-label">Aggregate Percentage (%):</label>
                    <input
                      type="number"
                      min="30"
                      max="100"
                      value={eligPercent}
                      onChange={(e) => setEligPercent(Number(e.target.value))}
                      className="wizard-input-control"
                      placeholder="e.g. 68"
                    />
                  </div>

                  <div className="wizard-field-item">
                    <label className="wizard-field-label">Maths &amp; Science Marks (%):</label>
                    <input
                      type="number"
                      min="30"
                      max="100"
                      value={eligMathMarks}
                      onChange={(e) => setEligMathMarks(Number(e.target.value))}
                      className="wizard-input-control"
                      placeholder="e.g. 65"
                    />
                  </div>

                  <div className="wizard-field-item">
                    <label className="wizard-field-label">Candidate Domicile:</label>
                    <select
                      value={eligDomicile}
                      onChange={(e) => setEligDomicile(e.target.value)}
                      className="wizard-select-control"
                    >
                      <option value="UP">Uttar Pradesh (UP Resident)</option>
                      <option value="NCR">Delhi / NCR</option>
                      <option value="Other">Other States (All-India Quota)</option>
                    </select>
                  </div>
                </div>

                <div className="wizard-check-action-bar">
                  <button
                    type="button"
                    className="btn-primary-royal"
                    onClick={handleCheckEligibility}
                  >
                    <CheckCircle2 size={18} />
                    <span>Evaluate My Admission Eligibility</span>
                  </button>
                </div>

                {eligResult && (
                  <div className={`eligibility-result-card ${eligResult.eligible ? "status-eligible" : "status-ineligible"}`}>
                    <div className="result-headline-row">
                      {eligResult.eligible ? (
                        <CheckCircle2 size={28} className="text-emerald flex-shrink-0" />
                      ) : (
                        <Info size={28} className="text-amber flex-shrink-0" />
                      )}
                      <div>
                        <h4>{eligResult.eligible ? "Eligible for Engineering Admission!" : "Requires Further Counseling"}</h4>
                        <span className="eligible-stream-title">{eligResult.stream}</span>
                      </div>
                    </div>

                    <p className="eligible-reason-desc">{eligResult.reason}</p>

                    {eligResult.eligible && (
                      <div className="documents-checklist-stage">
                        <h5>Required Verification Documents:</h5>
                        <div className="docs-checklist-grid">
                          <div className="doc-item">
                            <Check size={14} className="text-emerald" />
                            <span>Original 10th / 12th / ITI Marksheet &amp; Certificate</span>
                          </div>
                          <div className="doc-item">
                            <Check size={14} className="text-emerald" />
                            <span>Transfer Certificate (TC) &amp; Migration Certificate</span>
                          </div>
                          <div className="doc-item">
                            <Check size={14} className="text-emerald" />
                            <span>Aadhaar Card or Govt. ID Proof (Self-Attested)</span>
                          </div>
                          <div className="doc-item">
                            <Check size={14} className="text-emerald" />
                            <span>5 Passport-Size Photographs with White Background</span>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="result-proceed-actions">
                      <button
                        type="button"
                        className="btn-primary-royal"
                        onClick={() => onNavigate("register")}
                      >
                        <span>Proceed with Digital Application</span>
                        <ArrowRight size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn-secondary-glass"
                        onClick={() => setEnquiryOpen(true)}
                      >
                        <span>Request Counseling Call</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          <section id="admission" className="admission-process-section poly-reveal is-revealed">
            <div className="home-content-wrapper">
              <SectionHeading
                badge="ADMISSIONS 2026-27"
                title="Four Simple Steps to Enroll"
                subtitle="From your initial digital application to attending your first laboratory session, our transparent admission process is simple, quick, and supported by counseling mentors."
                center
              />

              <div className="admission-timeline-container" ref={tlRef} style={{ "--f": fill }}>
                <div className="timeline-center-rail">
                  <div className="timeline-rail-fill" />
                </div>

                <div className="timeline-steps-stack">
                  {STEPS.map((s, idx) => {
                    const Icon = s.icon;
                    const isActive = fill > (idx + 0.2) / STEPS.length;
                    return (
                      <div key={s.num} className={`timeline-step-row ${isActive ? "step-activated" : ""} ${idx % 2 === 0 ? "left-aligned" : "right-aligned"}`}>
                        <div className="step-card-box">
                          <div className="step-num-badge">
                            <span>Phase {s.num}</span>
                          </div>
                          <h4 className="step-card-title">{s.title}</h4>
                          <p className="step-card-desc">{s.text}</p>
                          <div className="step-tip-callout">
                            <CheckCircle size={14} className="text-royal flex-shrink-0" />
                            <small><strong>Applicant Tip:</strong> {s.tip}</small>
                          </div>
                        </div>

                        <div className="step-rail-node">
                          <div className="rail-node-circle">
                            <Icon size={18} />
                          </div>
                        </div>

                        <div className="step-spacer" />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="admission-lead-bar">
                <div className="lead-text-box">
                  <strong>Need personal guidance selecting the right engineering branch?</strong>
                  <p>Our faculty admissions counselors are available Monday to Saturday to assist candidates and parents.</p>
                </div>
                <div className="lead-actions-box">
                  <button
                    type="button"
                    className="btn-primary-royal"
                    onClick={() => setEnquiryOpen(true)}
                  >
                    <span>Submit Admission Enquiry</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {/* ====================================================================
          FACULTY PROFILES PAGE: ALL 6 FACULTY MEMBERS
          ==================================================================== */}
      {page === "faculty-profiles" && (
        <section id="faculty" className="distinguished-faculty-section poly-reveal is-revealed">
          <div className="home-content-wrapper">
            <SectionHeading
              badge="ACADEMIC LEADERSHIP"
              title="Distinguished Faculty & Research Mentors"
              subtitle="Learn directly from doctorate professors, senior toolmakers, and industry consultants with decades of practical engineering expertise."
              center
            />

            <div className="faculty-cards-grid poly-reveal-stagger is-revealed">
              {FACULTY_MEMBERS.map((fac, idx) => (
                <article key={idx} className="faculty-profile-card">
                  <div className="faculty-header-stage">
                    <Img src={fac.image} alt={fac.name} className="fac-portrait" />
                    <div className="fac-rating-pill">
                      <Star size={12} className="fill-amber text-amber" />
                      <span>{fac.rating.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="fac-content-body">
                    <span className="fac-dept-tag">{fac.dept}</span>
                    <h4 className="fac-name">{fac.name}</h4>
                    <span className="fac-role">{fac.role}</span>
                    <p className="fac-qual"><strong>Edu:</strong> {fac.qualification}</p>
                    <p className="fac-exp"><strong>Experience:</strong> {fac.experience}</p>
                    <p className="fac-papers"><strong>Research:</strong> {fac.papers}</p>

                    <div className="fac-actions-row">
                      <button
                        type="button"
                        className="btn-fac-consult"
                        onClick={() => {
                          setSelectedFaculty(fac);
                          setFacultyModal(true);
                        }}
                      >
                        <UserCheck size={14} />
                        <span>Book 1-on-1 Mentorship</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Minimal Subpage Footer Strip */}
      <footer className="master-university-footer" style={{ paddingTop: "32px", paddingBottom: "32px" }}>
        <div className="home-content-wrapper">
          <div className="footer-bottom-copyright-strip" style={{ borderTop: "none", paddingTop: 0 }}>
            <div className="copyright-text">
              © {currentYear} Subharti Polytechnic, Swami Vivekanand Subharti University. All rights reserved. Platform powered by CollegeOS.
            </div>
            <div className="footer-bottom-links">
              <button
                type="button"
                className="footer-top-btn"
                onClick={() => onNavigate("home")}
              >
                ← Return to Homepage
              </button>
              <button
                type="button"
                className="footer-top-btn"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              >
                Back to Top ↑
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Curriculum Modal */}
      {curriculumModal && selectedSubject && (
        <div className="modern-modal-backdrop" onClick={() => setCurriculumModal(false)}>
          <div className="modal-content-card modal-syllabus-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header-bar">
              <div className="modal-header-title-box">
                <span className="modal-super-badge">{selectedSubject.code} • SYLLABUS SPECIFICATION</span>
                <h3 className="modal-card-title">{selectedSubject.title}</h3>
              </div>
              <button type="button" className="modal-close-icon-btn" onClick={() => setCurriculumModal(false)} aria-label="Close">
                <X size={20} />
              </button>
            </div>
            <div className="syllabus-modal-body">
              <div className="syllabus-meta-pills-row">
                <span className="spec-pill"><strong>{selectedSubject.credits}</strong> Academic Credits</span>
                <span className="spec-pill">Mode: <strong>{selectedSubject.type}</strong></span>
                <span className="spec-pill">Exam: <strong>100 Marks (70 Ext + 30 Sessional)</strong></span>
              </div>
              <div className="syllabus-modules-box">
                <h4>Core Teaching Modules &amp; Lab Exercises:</h4>
                <p className="syllabus-modules-text">{selectedSubject.topics}</p>
                <ul className="syllabus-learning-outcomes">
                  <li>Formulate mathematical &amp; algorithmic proofs adhering to industrial safety standards.</li>
                  <li>Perform hands-on laboratory calibration using certified digital instrumentation.</li>
                  <li>Draft industry-standard technical reports and design blueprints.</li>
                </ul>
              </div>
            </div>
            <div className="modal-footer-strip">
              <button type="button" className="btn-secondary-glass" onClick={() => setCurriculumModal(false)}>
                Close Specification
              </button>
              <button
                type="button"
                className="btn-primary-royal"
                onClick={() => toast.info(`Preparing syllabus PDF for ${selectedSubject.title}...`, "Syllabus Download")}
              >
                <Download size={14} />
                <span>Download Module PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 360° Panorama Modal */}
      {hotspot360Modal && (
        <div className="modern-modal-backdrop" onClick={() => setHotspot360Modal(false)}>
          <div className="modal-content-card modal-large-360" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header-bar">
              <div className="modal-header-title-box">
                <span className="modal-super-badge">360° INTERACTIVE PANORAMA</span>
                <h3 className="modal-card-title">{activeHotspot.name}</h3>
              </div>
              <button type="button" className="modal-close-icon-btn" onClick={() => setHotspot360Modal(false)} aria-label="Close">
                <X size={20} />
              </button>
            </div>
            <div className="panorama-viewer-frame">
              <img src={activeHotspot.image} alt={activeHotspot.name} className="panorama-full-image" />
              <div className="panorama-compass-hud">
                <Compass size={22} className="compass-icon" />
                <span>N 28°59'48" | E 77°42'12" (High Definition 4K Sandbox)</span>
              </div>
              <div className="panorama-control-overlay">
                <span className="panorama-hint-tag">Drag or swipe to rotate 360° virtual field</span>
              </div>
            </div>
            <div className="modal-footer-strip">
              <div className="panorama-facility-info">
                <strong>Equipment Highlights:</strong> {activeHotspot.specs.join(" • ")}
              </div>
              <button
                type="button"
                className="btn-primary-royal"
                onClick={() => {
                  setHotspot360Modal(false);
                  setEnquiryOpen(true);
                }}
              >
                <span>Book On-Campus Lab Tour</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Faculty Mentorship Modal */}
      {facultyModal && selectedFaculty && (
        <div className="modern-modal-backdrop" onClick={() => setFacultyModal(false)}>
          <div className="modal-content-card modal-faculty-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header-bar">
              <div className="modal-header-title-box">
                <span className="modal-super-badge">ACADEMIC &amp; CAREER MENTORSHIP</span>
                <h3 className="modal-card-title">Schedule Session with {selectedFaculty.name}</h3>
              </div>
              <button type="button" className="modal-close-icon-btn" onClick={() => setFacultyModal(false)} aria-label="Close">
                <X size={20} />
              </button>
            </div>
            <div className="faculty-modal-body">
              <div className="faculty-summary-card">
                <img src={selectedFaculty.image} alt={selectedFaculty.name} className="fac-mini-img" />
                <div>
                  <h4>{selectedFaculty.name}</h4>
                  <span className="fac-mini-role">{selectedFaculty.role} ({selectedFaculty.dept})</span>
                  <span className="fac-mini-qual">{selectedFaculty.qualification}</span>
                </div>
              </div>
              <form
                className="faculty-consult-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  toast.success(`Mentorship consultation request sent to ${selectedFaculty.name}!`, "Consultation Requested");
                  setFacultyModal(false);
                }}
              >
                <div className="form-fields-grid">
                  <div className="field-block">
                    <label className="field-label">Student Name</label>
                    <input type="text" required placeholder="Sonu Kumar" className="lead-input-control" />
                  </div>
                  <div className="field-block">
                    <label className="field-label">Email or Phone</label>
                    <input type="text" required placeholder="+91 9876543210" className="lead-input-control" />
                  </div>
                  <div className="field-block">
                    <label className="field-label">Interested Branch / Subject</label>
                    <input type="text" defaultValue={selectedFaculty.dept} className="lead-input-control" />
                  </div>
                  <div className="field-block">
                    <label className="field-label">Preferred Time Slot</label>
                    <select className="lead-input-control">
                      <option>Morning (10:00 AM - 11:30 AM)</option>
                      <option>Afternoon (02:00 PM - 03:30 PM)</option>
                      <option>Evening (04:30 PM - 05:30 PM)</option>
                    </select>
                  </div>
                </div>
                <div className="field-block mt-3">
                  <label className="field-label">Specific Query or Guidance Required</label>
                  <textarea rows={3} placeholder="Ask regarding syllabus, lab facilities, placements, or lateral entry requirements..." className="lead-input-control" />
                </div>
                <div className="modal-footer-strip mt-4">
                  <button type="button" className="btn-secondary-glass" onClick={() => setFacultyModal(false)}>Cancel</button>
                  <button type="submit" className="btn-primary-royal">
                    <Send size={15} />
                    <span>Confirm Consultation Request</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Admission Enquiry Modal */}
      {enquiryOpen && (
        <div className="modern-modal-backdrop" onClick={() => setEnquiryOpen(false)}>
          <div className="modal-content-card enquiry-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-strip">
              <div className="modal-title-with-pill">
                <span className="badge-modern-pill">ADMISSIONS 2026-27</span>
                <h3 className="modal-headline">Admission &amp; Counseling Enquiry</h3>
              </div>
              <button type="button" className="modal-close-icon-btn" onClick={() => setEnquiryOpen(false)} aria-label="Close">
                <X size={20} />
              </button>
            </div>
            {enquirySuccess ? (
              <div className="enquiry-success-state">
                <div className="success-icon-ring">
                  <CheckCircle2 size={44} className="text-emerald" />
                </div>
                <h3 className="success-title">Enquiry Submitted Successfully!</h3>
                <p className="success-desc">
                  Thank you, <strong>{enquiryData.name || "Candidate"}</strong>. Our admissions counselor will contact you at <strong>{enquiryData.phone || "your number"}</strong> within 24 working hours.
                </p>
              </div>
            ) : (
              <form onSubmit={handleEnquirySubmit} className="enquiry-form-body">
                <p className="form-intro-note">
                  Fill in your details below to receive the official syllabus prospectus and schedule a personalized branch counseling session.
                </p>
                <div className="form-fields-grid">
                  <div className="form-field-group">
                    <label>Full Name *</label>
                    <input type="text" required placeholder="e.g. Sonu Kumar" value={enquiryData.name} onChange={(e) => setEnquiryData({ ...enquiryData, name: e.target.value })} />
                  </div>
                  <div className="form-field-group">
                    <label>Mobile Number *</label>
                    <input type="tel" required placeholder="e.g. +91 98765 43210" value={enquiryData.phone} onChange={(e) => setEnquiryData({ ...enquiryData, phone: e.target.value })} />
                  </div>
                  <div className="form-field-group">
                    <label>Email Address</label>
                    <input type="email" placeholder="e.g. student@gmail.com" value={enquiryData.email} onChange={(e) => setEnquiryData({ ...enquiryData, email: e.target.value })} />
                  </div>
                  <div className="form-field-group">
                    <label>Preferred Engineering Branch *</label>
                    <select value={enquiryData.branch} onChange={(e) => setEnquiryData({ ...enquiryData, branch: e.target.value })}>
                      <option value="Computer Science & Engineering">Computer Science &amp; Engineering</option>
                      <option value="Mechanical Engineering">Mechanical Engineering</option>
                      <option value="Electrical Engineering">Electrical Engineering</option>
                      <option value="Civil Engineering">Civil Engineering</option>
                      <option value="Electronics & Communication">Electronics &amp; Communication</option>
                    </select>
                  </div>
                  <div className="form-field-group full-width">
                    <label>10th / 12th Percentage or Grade (Optional)</label>
                    <input type="text" placeholder="e.g. 78% or Grade A" value={enquiryData.score} onChange={(e) => setEnquiryData({ ...enquiryData, score: e.target.value })} />
                  </div>
                  <div className="form-field-group full-width">
                    <label>Any Specific Questions?</label>
                    <textarea rows="3" placeholder="Ask about hostel, fee installments, scholarships, or lateral entry..." value={enquiryData.query} onChange={(e) => setEnquiryData({ ...enquiryData, query: e.target.value })} />
                  </div>
                </div>
                <div className="modal-footer-strip">
                  <button type="button" className="btn-secondary-glass" onClick={() => setEnquiryOpen(false)}>Cancel</button>
                  <button type="submit" className="btn-primary-royal">
                    <Send size={15} />
                    <span>Submit Enquiry</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

# CollegeOS — Polytechnic College Management System
**Institution:** Subharti Polytechnic · Swami Vivekanand Subharti University  
**Stack:** React 19 · Vite 8 · Three.js · Recharts · Node.js · Express · MongoDB & Mongoose · JWT · ImageKit · Tesseract.js

---

## 1. Project Overview

**CollegeOS** is a full-stack Polytechnic College Management System engineered for **Subharti Polytechnic** across 5 diploma engineering branches (**CSE, Mechanical, Electrical, Civil, ECE**), 3 academic years, and 6 semesters. It provides dedicated, role-isolated portals for **Students, Teachers, Coordinators, HODs, and the Principal** (plus Admin utilities), backed by a RESTful Node.js/Express API and MongoDB Atlas.

---

## 2. Core Features

- **Authentication & Role-Based Access Control (RBAC):** JWT cookie + Bearer token authentication, `bcryptjs` password hashing, email OTP verification, password reset flow, and backend `protect` + `authorize(...)` enforcement.
- **Student Management:** Student registration, profiles, branch/year/semester assignment, search & filtering, and public/staff directories.
- **Attendance Management:** Daily college attendance and subject-session attendance, Present/Absent/Leave tracking, duplicate prevention, attendance percentage & monthly calendar reports.
- **Examination & Sessional Management:** Exam schedules, three-sessional internal marks entry, external marks, multi-stage verification workflow (Teacher $\rightarrow$ Coordinator $\rightarrow$ HOD $\rightarrow$ Principal), result publication, and printable SVSU marksheet.
- **Assignment Management:** Subject-wise assignments, deadlines, file attachments, student submissions, late submission status, and teacher grading with marks & feedback.
- **Timetable Management:** Weekly branch & semester-wise timetables, classroom allocation, faculty availability, break-aware conflict detection, and Tesseract.js OCR timetable draft extraction.
- **Digital Lectures & Study Notes:** Video lecture streaming (HTTP 206 range requests), chunked uploads, watch-progress tracking, and downloadable study notes.
- **Leave Management & Notifications:** Student/staff leave applications, HOD/Principal approval workflow, notices, and read/unread notifications.
- **UI/UX System:** Navy + Orange + White executive design system, dark/light theme support, collapsible sidebar, breadcrumbs, `⌘K` command search, global toast notifications, confirmation dialogs, and loading skeletons.

---

## 3. System Architecture

```text
CollegeOS/
├── frontend/                     # React 19 + Vite SPA
│   ├── public/                   # Static branding assets (SVSU seal, campus photos, 404.html)
│   ├── src/
│   │   ├── components/           # Navbar, DashboardLayout, ui/ (Toast, ConfirmDialog, Skeleton), attendance/, assignment/, timetable/
│   │   ├── context/              # ThemeContext
│   │   ├── pages/                # Home, Login, Register, Dashboard, Profile, student/, teacher/, coordinator/, hod/, principal/, admin/
│   │   ├── services/             # authApi.js (centralized API client)
│   │   └── utils/                # assetUrl.js, timetableConstants.js
│   └── package.json
│
├── backend/                      # Express & MongoDB REST API
│   ├── src/
│   │   ├── config/               # db.js (MongoDB Atlas / local connection manager)
│   │   ├── controllers/          # auth, profile, dashboard, academic, attendance, assignment, lecture, note, timetable, studentDirectory
│   │   ├── middleware/           # authMiddleware (protect/authorize), rateLimitMiddleware, errorMiddleware, multer upload middlewares
│   │   ├── models/               # 40 Mongoose schemas (User, StudentProfile, Attendance, ExamMark, Assignment, Timetable, etc.)
│   │   ├── routes/               # 10 Express route modules mounted under /api
│   │   ├── services/             # emailService, imageKitService, timetableConflictService, timetableOcrService
│   │   └── utils/                # tokens, uploadPaths, seed.js
│   ├── tests/                    # Automated API integration tests (node:test + supertest)
│   ├── .env.example              # Safe environment template (no secrets)
│   └── package.json
│
├── render.yaml                   # Render backend deployment blueprint
└── README.md
```

---

## 4. Roles & Permissions

| Role | Dashboard & Scope | Backend Enforcement |
| :--- | :--- | :--- |
| **Student** | Own attendance, subject attendance, timetable, assignments, notes, lectures, published results, fees, leaves | Restricted to own `userId` and assigned branch/semester |
| **Teacher** | Assigned classes, attendance register, assignments & grading, sessional marks entry, notes & lectures, leave requests | `authorize("teacher", ...)` on staff endpoints |
| **Coordinator** | Timetable coordination & conflict checks, exam mark verification, academic calendar, rooms, approvals | `authorize("coordinator", ...)` on verification & scheduling |
| **HOD** | Department students & faculty management, subjects, labs, attendance reports, marks approval, leave approvals | `authorize("hod", ...)` on department-level approvals |
| **Principal** | Institution-wide KPIs, branch analytics, final result sanctioning, college notices, faculty/student oversight | `authorize("principal", ...)` on executive sanctioning |

---

## 5. Installation & Setup

### Prerequisites
- **Node.js** v18+ (tested on Node v25)
- **MongoDB** (local `127.0.0.1:27017` or MongoDB Atlas URI)

### 1. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Environment Variables
Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`. Never commit `.env` files.

### 3. Seed Demo Accounts (Optional for Demonstration)
```bash
cd backend
npm run seed
```
This seeds synthetic demo accounts (`student.demo@subharti.org`, `teacher.demo@subharti.org`, `coordinator.demo@subharti.org`, `hod.demo@subharti.org`, `principal.demo@subharti.org`) without overwriting existing records.

### 4. Run Locally
```bash
# Terminal 1 — Backend (http://localhost:5000)
cd backend && npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd frontend && npm run dev
```

---

## 6. Verification & Build Status

- **Frontend Lint (`npx oxlint --quiet`)**: Passed (0 errors after fixing `rules-of-hooks` in `TeachingAttendanceCalendar.jsx`, `Home.jsx`, and `StudentFeedback.jsx`).
- **Frontend Production Build (`npm run build`)**: Passed (`2548` modules bundled cleanly into `frontend/dist`).
- **Backend Syntax Check (`node --check`)**: Passed for `server.js`, `app.js`, and `timetableConflictService.js`.
- **Backend Automated Tests (`npm test` in `backend/`)**: Require a running local MongoDB server at `mongodb://127.0.0.1:27017/collegeos_test` (not active in the sandboxed environment).

---

## 7. Known Limitations

- **Ephemeral Local Uploads on Free PaaS:** While profile avatars, covers, and student documents upload to **ImageKit** cloud CDN, lecture videos, notes, and assignment files use local disk (`uploads/`) unless a Render Persistent Disk or cloud object storage is attached.
- **Simulated / Placeholder Modules:** Public fee payment (`POST /api/academic/fees/pay`) records simulated fee transactions without a live payment gateway; real-time WebSocket chat (`Socket.IO`) is not implemented.
- **Static GitHub Pages Frontend:** GitHub Pages hosts static frontend assets only; live API calls require deploying the Node/Express backend (e.g. via `render.yaml`) and setting `VITE_API_BASE_URL`.

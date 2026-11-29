import express from "express";
import { authorize, protect } from "../middleware/authMiddleware.js";
import {
  aiChatUserLimiter,
  aiEnquiryLimiter,
  aiGlobalLimiter,
  optionalProtect
} from "../middleware/aiRateLimitMiddleware.js";
import {
  createAdminKnowledge,
  deleteAdminKnowledge,
  getAdminEnquiries,
  getAdminKnowledge,
  getAdminLogs,
  getAdminStats,
  getAiHealth,
  postChat,
  postEnquiry,
  postFeedback,
  seedAdminKnowledge,
  updateAdminEnquiry,
  updateAdminKnowledge
} from "../controllers/aiController.js";

const router = express.Router();

// Public & Authenticated Assistant Routes
router.get("/health", getAiHealth);
router.post("/chat", aiGlobalLimiter, optionalProtect, aiChatUserLimiter, postChat);
router.post("/feedback", aiGlobalLimiter, postFeedback);
router.post("/enquiries", aiEnquiryLimiter, optionalProtect, postEnquiry);

// Authorized Staff / Admin Management Routes
const STAFF_ADMIN_ROLES = ["admin", "principal", "coordinator"];

router.get("/admin/stats", protect, authorize(...STAFF_ADMIN_ROLES), getAdminStats);
router.get("/admin/knowledge", protect, authorize(...STAFF_ADMIN_ROLES), getAdminKnowledge);
router.post("/admin/knowledge/seed", protect, authorize(...STAFF_ADMIN_ROLES), seedAdminKnowledge);
router.post("/admin/knowledge", protect, authorize(...STAFF_ADMIN_ROLES), createAdminKnowledge);
router.put("/admin/knowledge/:id", protect, authorize(...STAFF_ADMIN_ROLES), updateAdminKnowledge);
router.delete("/admin/knowledge/:id", protect, authorize(...STAFF_ADMIN_ROLES), deleteAdminKnowledge);
router.get("/admin/logs", protect, authorize(...STAFF_ADMIN_ROLES), getAdminLogs);
router.get("/admin/enquiries", protect, authorize(...STAFF_ADMIN_ROLES), getAdminEnquiries);
router.patch("/admin/enquiries/:id", protect, authorize(...STAFF_ADMIN_ROLES), updateAdminEnquiry);

export default router;

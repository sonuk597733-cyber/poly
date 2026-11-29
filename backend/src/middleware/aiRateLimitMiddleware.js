import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const DEFAULT_JWT_SECRET = "collegeos_dev_jwt_secret_change_in_production_svsu_2026";

/**
 * Optional authentication middleware:
 * Identifies logged-in user from JWT cookie or Authorization Bearer token if present,
 * without blocking unauthenticated public visitors. Never trusts client-submitted roles/IDs.
 */
export async function optionalProtect(req, _res, next) {
  let token = null;
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.cookies && req.cookies.collegeos_token) {
    token = req.cookies.collegeos_token;
  }

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const secret = process.env.JWT_SECRET || DEFAULT_JWT_SECRET;
    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.id).select("fullName role branch status");
    if (user && user.status !== "suspended") {
      req.user = user;
    } else {
      req.user = null;
    }
  } catch {
    req.user = null;
  }

  next();
}

/**
 * Global AI request limiter (protects free-tier quota across the entire app)
 */
export const aiGlobalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  skip: () => process.env.NODE_ENV === "test",
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Subharti AI is currently experiencing high traffic. Please try again in a few minutes or contact +91 96390 10542."
  }
});

/**
 * Per-user AI chat limiter:
 * - Authenticated users: 45 requests / 15 minutes
 * - Public visitors: 20 requests / 15 minutes per IP
 */
export const aiChatUserLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: (req) => (req.user ? 45 : 20),
  keyGenerator: (req) => (req.user ? `user:${req.user._id}` : `ip:${req.ip}`),
  skip: () => process.env.NODE_ENV === "test",
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many AI chat requests. Please wait a few minutes before sending more questions, or submit an Admission Enquiry."
  }
});

/**
 * Admission enquiry spam limiter (5 enquiries / hour per IP)
 */
export const aiEnquiryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  skip: () => process.env.NODE_ENV === "test",
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many enquiry submissions from this device. Please call +91 96390 10542 for immediate assistance."
  }
});

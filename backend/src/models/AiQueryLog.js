import mongoose from "mongoose";

const aiQueryLogSchema = new mongoose.Schema(
  {
    userRole: {
      type: String,
      enum: ["public", "student", "teacher", "coordinator", "hod", "principal", "admin"],
      default: "public",
      index: true
    },
    isAuthenticated: {
      type: Boolean,
      default: false
    },
    language: {
      type: String,
      enum: ["en", "hi", "hinglish"],
      default: "en"
    },
    question: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },
    answerPreview: {
      type: String,
      trim: true,
      maxlength: 1200
    },
    provider: {
      type: String,
      enum: ["gemini", "cache", "greeting", "knowledge_fallback", "quota_fallback", "guardrail"],
      required: true,
      index: true
    },
    fallbackReason: {
      type: String,
      default: null
    },
    model: {
      type: String,
      default: "none"
    },
    groundedSources: {
      type: [String],
      default: []
    },
    unanswered: {
      type: Boolean,
      default: false,
      index: true
    },
    escalated: {
      type: Boolean,
      default: false
    },
    feedback: {
      type: String,
      enum: ["up", "down", null],
      default: null,
      index: true
    },
    feedbackComment: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300
    },
    latencyMs: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
);

aiQueryLogSchema.index({ createdAt: -1 });

const AiQueryLog = mongoose.model("AiQueryLog", aiQueryLogSchema);
export default AiQueryLog;

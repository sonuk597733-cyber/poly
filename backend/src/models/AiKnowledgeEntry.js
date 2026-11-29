import mongoose from "mongoose";

export const KNOWLEDGE_CATEGORIES = [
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

const aiKnowledgeEntrySchema = new mongoose.Schema(
  {
    category: {
      type: String,
      required: true,
      enum: KNOWLEDGE_CATEGORIES,
      index: true
    },
    title: {
      type: String,
      required: [true, "Knowledge title is required"],
      trim: true,
      maxlength: 180
    },
    content: {
      type: String,
      required: [true, "Knowledge content is required"],
      trim: true,
      maxlength: 4000
    },
    keywords: {
      type: [String],
      default: []
    },
    source: {
      type: String,
      trim: true,
      default: "Subharti Polytechnic Official Website"
    },
    isFaq: {
      type: Boolean,
      default: false,
      index: true
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    }
  },
  { timestamps: true }
);

aiKnowledgeEntrySchema.index({ title: "text", content: "text", keywords: "text" });

const AiKnowledgeEntry = mongoose.model("AiKnowledgeEntry", aiKnowledgeEntrySchema);
export default AiKnowledgeEntry;

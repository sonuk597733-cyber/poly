import mongoose from "mongoose";

export const ENQUIRY_BRANCHES = [
  "Computer Science & Engineering",
  "Mechanical Engineering",
  "Electrical Engineering",
  "Civil Engineering",
  "Electronics & Communication Engineering",
  "Direct 2nd Year Lateral Entry",
  "Undecided / General Counseling"
];

const admissionEnquirySchema = new mongoose.Schema(
  {
    studentName: {
      type: String,
      required: [true, "Student name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [100, "Name cannot exceed 100 characters"]
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
      match: [/^[6-9]\d{9}$/, "Please provide a valid 10-digit Indian mobile number"]
    },
    branch: {
      type: String,
      required: [true, "Interested branch is required"],
      enum: ENQUIRY_BRANCHES
    },
    session: {
      type: String,
      trim: true,
      default: "2026-27",
      maxlength: 30
    },
    question: {
      type: String,
      trim: true,
      default: "",
      maxlength: [800, "Enquiry message cannot exceed 800 characters"]
    },
    consentGiven: {
      type: Boolean,
      required: [true, "Consent is required"],
      validate: {
        validator: (v) => v === true,
        message: "Explicit consent is required to submit an admission enquiry"
      }
    },
    status: {
      type: String,
      enum: ["new", "contacted", "resolved", "closed"],
      default: "new",
      index: true
    },
    staffNotes: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500
    },
    source: {
      type: String,
      enum: ["ai_assistant", "website_form"],
      default: "ai_assistant"
    },
    submittedByUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    }
  },
  { timestamps: true }
);

admissionEnquirySchema.index({ phone: 1, branch: 1, createdAt: -1 });

const AdmissionEnquiry = mongoose.model("AdmissionEnquiry", admissionEnquirySchema);
export default AdmissionEnquiry;

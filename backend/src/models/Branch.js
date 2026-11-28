import mongoose from "mongoose";

const branchSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Branch code is required"],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [2, "Branch code must be at least 2 characters"],
      maxlength: [12, "Branch code cannot exceed 12 characters"],
      index: true
    },
    name: {
      type: String,
      required: [true, "Department name is required"],
      trim: true,
      maxlength: [120, "Department name cannot exceed 120 characters"]
    },
    seats: {
      type: Number,
      required: true,
      min: [1, "Approved intake seats must be at least 1"],
      max: [1000, "Approved intake seats cannot exceed 1000"],
      default: 60
    },
    semesters: {
      type: String,
      default: "1 through 6",
      trim: true
    },
    hodName: {
      type: String,
      default: "Department HOD",
      trim: true
    },
    accreditationStatus: {
      type: String,
      default: "Active & Accredited",
      trim: true
    },
    isEnabled: {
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
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id ? ret._id.toString() : ret.id;
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

const Branch = mongoose.model("Branch", branchSchema);
export default Branch;

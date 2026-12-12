import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, default: "", trim: true },
    role: { type: String, enum: ["student", "staff"], default: "student" },
    campus: { type: String, default: "Northwood University", trim: true },
    avatar: { type: String, default: "" },
    memberSince: {
      type: String,
      default: () =>
        new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" }),
    },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        delete ret.resetTokenHash;
        delete ret.resetTokenExpires;
        return ret;
      },
    },
  }
);

export const User = mongoose.model("User", userSchema);

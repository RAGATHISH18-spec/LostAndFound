import mongoose from "mongoose";

export const CLAIM_STATUSES = ["Pending", "Approved", "Rejected", "Completed"];

const claimSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    itemRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true,
      index: true,
    },
    itemCode: { type: String, required: true, trim: true },
    itemName: { type: String, required: true, trim: true },
    image: { type: String, default: "" },
    claimant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    claimantName: { type: String, required: true, trim: true },
    claimantEmail: { type: String, required: true, trim: true },
    status: { type: String, enum: CLAIM_STATUSES, default: "Pending", index: true },
    verification: { type: String, default: "Awaiting review", trim: true },
    verificationAnswer: { type: String, default: "", trim: true },
    submitted: {
      type: String,
      default: () =>
        new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret.code;
        ret.item = ret.itemName;
        ret.itemId = ret.itemCode;
        ret.claimant = ret.claimant?.toString?.() ?? ret.claimant;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const Claim = mongoose.model("Claim", claimSchema);

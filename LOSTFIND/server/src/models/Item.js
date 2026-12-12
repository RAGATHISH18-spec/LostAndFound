import mongoose from "mongoose";

export const ITEM_CATEGORIES = [
  "Electronics",
  "Accessories",
  "Books & Notes",
  "Clothing",
  "Keys & Cards",
  "Other",
];

export const LOST_STATUSES = ["Searching", "Matched", "Returned"];
export const FOUND_STATUSES = ["Available", "Claim pending", "Claim approved", "Returned"];

const itemSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    kind: { type: String, enum: ["lost", "found"], required: true, index: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: ITEM_CATEGORIES, required: true, index: true },
    description: { type: String, required: true, trim: true },
    brand: { type: String, default: "", trim: true },
    colour: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    date: { type: String, required: true, trim: true, index: true },
    time: { type: String, default: "", trim: true },
    status: {
      type: String,
      enum: [...new Set([...LOST_STATUSES, ...FOUND_STATUSES])],
      required: true,
      index: true,
    },
    image: { type: String, default: "" },
    contact: { type: String, default: "", trim: true },
    storage: { type: String, default: "", trim: true },
    secretQuestion: { type: String, default: "", trim: true },
    secretAnswer: { type: String, default: "", select: false, trim: true },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret.code;
        ret.reportedBy = ret.reportedBy?.toString?.() ?? ret.reportedBy;
        delete ret._id;
        delete ret.__v;
        delete ret.secretAnswer;
        return ret;
      },
    },
  }
);

itemSchema.index({ kind: 1, date: -1 });
itemSchema.index({ name: "text", description: "text", location: "text", brand: "text", colour: "text" });

export const Item = mongoose.model("Item", itemSchema);

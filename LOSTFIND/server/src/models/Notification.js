import mongoose from "mongoose";
import { formatRelativeTime } from "../utils/formatTime.js";

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
    icon: { type: String, enum: ["match", "claim", "report"], default: "report" },
    unread: { type: Boolean, default: true, index: true },
    relatedItemCode: { type: String, default: "" },
    displayTime: { type: String, default: "" },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.time = ret.displayTime || formatRelativeTime(ret.createdAt);
        delete ret._id;
        delete ret.__v;
        delete ret.user;
        delete ret.displayTime;
        return ret;
      },
    },
  }
);

export const Notification = mongoose.model("Notification", notificationSchema);

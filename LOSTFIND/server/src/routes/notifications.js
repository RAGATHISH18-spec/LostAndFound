import express from "express";
import { Notification } from "../models/Notification.js";
import { HttpError, requireAuth } from "../middleware/auth.js";

const router = express.Router();

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const notifications = await Notification.find({ user: req.user._id }).sort({
      createdAt: -1,
    });
    return res.json({
      notifications: notifications.map((n) => n.toJSON()),
    });
  } catch (err) {
    return next(err);
  }
});

router.patch("/read-all", requireAuth, async (req, res, next) => {
  try {
    await Notification.updateMany(
      { user: req.user._id, unread: true },
      { $set: { unread: false } }
    );
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.patch("/:id/read", requireAuth, async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: { unread: false } },
      { new: true }
    );
    if (!notification) {
      throw new HttpError(404, "Notification not found");
    }
    return res.json({ notification: notification.toJSON() });
  } catch (err) {
    return next(err);
  }
});

export default router;

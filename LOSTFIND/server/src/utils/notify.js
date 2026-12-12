import { Notification } from "../models/Notification.js";
import { User } from "../models/User.js";

export async function createAndEmitNotification({
  io,
  userId,
  title,
  body,
  icon = "report",
  relatedItemCode = "",
}) {
  const doc = await Notification.create({
    user: userId,
    title,
    body,
    icon,
    unread: true,
    relatedItemCode,
  });

  const payload = doc.toJSON();
  if (io) {
    io.to(`user:${userId.toString()}`).emit("notification", {
      ...payload,
      message: payload.body,
    });
  }
  return payload;
}

export async function notifyStaff({
  io,
  title,
  body,
  icon = "claim",
  relatedItemCode = "",
}) {
  const staffMembers = await User.find({ role: "staff" }).select("_id");
  await Promise.all(
    staffMembers.map((staff) =>
      createAndEmitNotification({
        io,
        userId: staff._id,
        title,
        body,
        icon,
        relatedItemCode,
      })
    )
  );
}

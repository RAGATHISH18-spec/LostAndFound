import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Claim } from "../models/Claim.js";
import { Item } from "../models/Item.js";
import { HttpError, requireAuth, requireRole } from "../middleware/auth.js";
import { generateClaimCode } from "../utils/codes.js";
import { createAndEmitNotification, notifyStaff } from "../utils/notify.js";

const router = express.Router();

const createClaimSchema = z.object({
  itemId: z.string().trim().min(1, "Item ID is required"),
  verificationAnswer: z.string().trim().optional().default(""),
});

const updateClaimSchema = z.object({
  status: z.enum(["Approved", "Rejected", "Completed"]),
});

async function findClaimByParam(idParam) {
  const byCode = await Claim.findOne({ code: idParam });
  if (byCode) return byCode;
  if (mongoose.isValidObjectId(idParam)) {
    return Claim.findById(idParam);
  }
  return null;
}

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const filter = req.user.role === "staff" ? {} : { claimant: req.user._id };
    const claims = await Claim.find(filter)
      .populate("itemRef", "secretQuestion storage location")
      .sort({ createdAt: -1 });

    const serialized = claims.map((claim) => {
      const json = claim.toJSON();
      const itemDoc = claim.itemRef;
      if (itemDoc && typeof itemDoc === "object") {
        json.secretQuestion = itemDoc.secretQuestion || "";
        json.storage = itemDoc.storage || "";
        json.location = itemDoc.location || "";
      }
      delete json.itemRef;
      return json;
    });

    return res.json({ claims: serialized });
  } catch (err) {
    return next(err);
  }
});

router.post("/", requireAuth, async (req, res, next) => {
  try {
    const { itemId, verificationAnswer } = createClaimSchema.parse(req.body);

    const foundItem =
      (await Item.findOne({ code: itemId, kind: "found" })) ||
      (mongoose.isValidObjectId(itemId)
        ? await Item.findOne({ _id: itemId, kind: "found" })
        : null);

    if (!foundItem) {
      throw new HttpError(404, "Found item not found");
    }

    if (foundItem.status === "Returned" || foundItem.status === "Claim approved") {
      throw new HttpError(409, "This item is no longer available to claim");
    }

    const existingPending = await Claim.findOne({
      itemRef: foundItem._id,
      claimant: req.user._id,
      status: "Pending",
    });

    if (existingPending) {
      throw new HttpError(409, "You already have an open claim for this item");
    }

    const code = await generateClaimCode();
    const claim = await Claim.create({
      code,
      itemRef: foundItem._id,
      itemCode: foundItem.code,
      itemName: foundItem.name,
      image: foundItem.image,
      claimant: req.user._id,
      claimantName: req.user.name,
      claimantEmail: req.user.email,
      status: "Pending",
      verification: "Awaiting review",
      verificationAnswer,
    });

    if (foundItem.status === "Available") {
      foundItem.status = "Claim pending";
      await foundItem.save();
    }

    const io = req.app.get("io");
    await Promise.all([
      createAndEmitNotification({
        io,
        userId: req.user._id,
        title: "Claim request received",
        body: `Your claim for ${foundItem.name} is being reviewed.`,
        icon: "claim",
        relatedItemCode: foundItem.code,
      }),
      notifyStaff({
        io,
        title: "New claim submitted",
        body: `${req.user.name} submitted a claim for ${foundItem.name} (${foundItem.code}).`,
        icon: "claim",
        relatedItemCode: foundItem.code,
      }),
    ]);

    return res.status(201).json({
      claim: claim.toJSON(),
      item: foundItem.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

router.patch("/:id", requireAuth, requireRole("staff"), async (req, res, next) => {
  try {
    const { status } = updateClaimSchema.parse(req.body);
    const claim = await findClaimByParam(req.params.id);
    if (!claim) {
      throw new HttpError(404, "Claim not found");
    }

    claim.status = status;
    claim.verification = status === "Rejected" ? "Review complete" : "Verified";
    claim.reviewedBy = req.user._id;
    await claim.save();

    const itemStatusMap = {
      Approved: "Claim approved",
      Completed: "Returned",
      Rejected: "Available",
    };

    const updatedItem = await Item.findByIdAndUpdate(
      claim.itemRef,
      { status: itemStatusMap[status] },
      { new: true }
    );

    const io = req.app.get("io");
    const messageByStatus = {
      Approved: `Your claim for ${claim.itemName} was approved! Please bring your campus ID to collect it.`,
      Completed: `Your ${claim.itemName} has been marked as returned. Glad it made it back!`,
      Rejected: `Your claim for ${claim.itemName} was not approved. Contact staff if you need a follow-up.`,
    };

    await createAndEmitNotification({
      io,
      userId: claim.claimant,
      title: `Claim ${status.toLowerCase()}`,
      body: messageByStatus[status],
      icon: "claim",
      relatedItemCode: claim.itemCode,
    });

    return res.json({
      claim: claim.toJSON(),
      item: updatedItem ? updatedItem.toJSON() : null,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;

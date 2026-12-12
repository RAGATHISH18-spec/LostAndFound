import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import {
  FOUND_STATUSES,
  ITEM_CATEGORIES,
  Item,
  LOST_STATUSES,
} from "../models/Item.js";
import { Claim } from "../models/Claim.js";
import { HttpError, optionalAuth, requireAuth } from "../middleware/auth.js";
import { generateItemCode } from "../utils/codes.js";
import { attachBestMatchScore, computeMatchScore } from "../utils/matching.js";
import { createAndEmitNotification } from "../utils/notify.js";

const router = express.Router();

const DEFAULT_LOST_IMAGE =
  "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=700&q=80";
const DEFAULT_FOUND_IMAGE =
  "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=700&q=80";

const createItemSchema = z.object({
  kind: z.enum(["lost", "found"]),
  name: z.string().trim().min(2, "Enter an item name"),
  category: z.enum(ITEM_CATEGORIES),
  description: z.string().trim().min(12, "Add at least a little more detail"),
  brand: z.string().trim().optional().default(""),
  colour: z.string().trim().min(2, "Enter a colour"),
  location: z.string().trim().min(2, "Enter a location"),
  date: z.string().trim().min(1, "Choose a date"),
  time: z.string().trim().optional().default(""),
  image: z.string().trim().optional().default(""),
  contact: z.string().trim().optional().default(""),
  storage: z.string().trim().optional().default(""),
  secretQuestion: z.string().trim().optional().default(""),
  secretAnswer: z.string().trim().optional().default(""),
});

const updateItemSchema = z.object({
  name: z.string().trim().min(2).optional(),
  category: z.enum(ITEM_CATEGORIES).optional(),
  description: z.string().trim().min(12).optional(),
  brand: z.string().trim().optional(),
  colour: z.string().trim().min(2).optional(),
  location: z.string().trim().min(2).optional(),
  date: z.string().trim().min(1).optional(),
  time: z.string().trim().optional(),
  status: z.enum([...new Set([...LOST_STATUSES, ...FOUND_STATUSES])]).optional(),
  image: z.string().trim().optional(),
  contact: z.string().trim().optional(),
  storage: z.string().trim().optional(),
  secretQuestion: z.string().trim().optional(),
  secretAnswer: z.string().trim().optional(),
});

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function findItemByParam(idParam) {
  const byCode = await Item.findOne({ code: idParam });
  if (byCode) return byCode;
  if (mongoose.isValidObjectId(idParam)) {
    return Item.findById(idParam);
  }
  return null;
}

function sanitizeItemForViewer(itemObj, viewer) {
  const isStaff = viewer?.role === "staff";
  const isOwner = viewer && itemObj.reportedBy === viewer.id;
  if (!isStaff && !isOwner) {
    const { contact: _hiddenContact, ...rest } = itemObj;
    return rest;
  }
  return itemObj;
}

router.get("/matches", requireAuth, async (req, res, next) => {
  try {
    const [userLostItems, foundCandidates] = await Promise.all([
      Item.find({ kind: "lost", reportedBy: req.user._id }),
      Item.find({
        kind: "found",
        status: { $in: ["Available", "Claim pending"] },
      }).sort({ date: -1, createdAt: -1 }),
    ]);

    const scored = attachBestMatchScore(foundCandidates, userLostItems)
      .filter((item) => item.match > 0)
      .sort((a, b) => b.match - a.match)
      .map((item) => sanitizeItemForViewer(item, req.user));

    return res.json({ items: scored });
  } catch (err) {
    return next(err);
  }
});

router.get("/", optionalAuth, async (req, res, next) => {
  try {
    const kind = req.query.kind === "found" || req.query.kind === "lost" ? req.query.kind : undefined;
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 5));
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
    const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
    const sortDir = req.query.sort === "date_asc" ? 1 : -1;

    const filter = {};
    if (kind) filter.kind = kind;

    if (kind === "lost") {
      if (!req.user) {
        throw new HttpError(401, "Authentication required to view lost item reports");
      }
      if (req.user.role !== "staff") {
        filter.reportedBy = req.user._id;
      }
    }

    if (category && category !== "All categories") {
      filter.category = category;
    }

    if (status && status !== "All statuses") {
      filter.status = status;
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { name: regex },
        { description: regex },
        { location: regex },
        { brand: regex },
        { colour: regex },
        { code: regex },
      ];
    }

    const [docs, total] = await Promise.all([
      Item.find(filter)
        .sort({ date: sortDir, createdAt: sortDir })
        .skip((page - 1) * limit)
        .limit(limit),
      Item.countDocuments(filter),
    ]);

    let items = docs.map((doc) => doc.toJSON());

    if (req.user && (!kind || kind === "found")) {
      const userLostItems = await Item.find({ kind: "lost", reportedBy: req.user._id });
      const foundOnly = items.filter((item) => item.kind === "found");
      const scoredFound = new Map(
        attachBestMatchScore(foundOnly, userLostItems).map((item) => [item.id, item.match])
      );
      items = items.map((item) =>
        item.kind === "found" ? { ...item, match: scoredFound.get(item.id) ?? 0 } : item
      );
    }

    items = items.map((item) => sanitizeItemForViewer(item, req.user));

    return res.json({
      items,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/:id", optionalAuth, async (req, res, next) => {
  try {
    const doc = await findItemByParam(req.params.id);
    if (!doc) {
      throw new HttpError(404, "Item not found");
    }

    let item = doc.toJSON();
    if (item.kind === "found" && req.user) {
      const userLostItems = await Item.find({ kind: "lost", reportedBy: req.user._id });
      const [scored] = attachBestMatchScore([item], userLostItems);
      item = scored;
    }

    return res.json({ item: sanitizeItemForViewer(item, req.user) });
  } catch (err) {
    return next(err);
  }
});

router.post("/", requireAuth, async (req, res, next) => {
  try {
    const data = createItemSchema.parse(req.body);
    if (data.kind === "found" && req.user.role !== "staff") {
      throw new HttpError(403, "Only campus staff can add found items");
    }
    if (data.kind === "lost" && !data.contact) {
      data.contact = req.user.email;
    }
    if (data.kind === "found" && (!data.storage || !data.secretQuestion || !data.secretAnswer)) {
      throw new HttpError(400, "Found items require storage location, secret question, and answer");
    }

    const code = await generateItemCode(data.kind);
    const item = await Item.create({
      ...data,
      code,
      status: data.kind === "lost" ? "Searching" : "Available",
      image:
        data.image || (data.kind === "lost" ? DEFAULT_LOST_IMAGE : DEFAULT_FOUND_IMAGE),
      reportedBy: req.user._id,
    });

    const io = req.app.get("io");
    const jsonItem = item.toJSON();

    if (data.kind === "found") {
      const lostItems = await Item.find({
        kind: "lost",
        status: { $in: ["Searching", "Matched"] },
      });

      for (const lostItem of lostItems) {
        const score = computeMatchScore(lostItem, jsonItem);
        if (score >= 55) {
          if (score >= 75 && lostItem.status === "Searching") {
            lostItem.status = "Matched";
            await lostItem.save();
          }
          await createAndEmitNotification({
            io,
            userId: lostItem.reportedBy,
            title: "We found a possible match",
            body: `A ${jsonItem.name} (${score}% match) looks like your lost ${lostItem.name}.`,
            icon: "match",
            relatedItemCode: jsonItem.id,
          });
        }
      }
    } else {
      const availableFound = await Item.find({
        kind: "found",
        status: { $in: ["Available", "Claim pending"] },
      });
      const topScore = availableFound.reduce(
        (best, foundItem) => Math.max(best, computeMatchScore(jsonItem, foundItem)),
        0
      );
      if (topScore >= 75) {
        item.status = "Matched";
        await item.save();
        await createAndEmitNotification({
          io,
          userId: req.user._id,
          title: "Possible match already in inventory",
          body: `Your lost ${jsonItem.name} matched an item in campus inventory (${topScore}% match).`,
          icon: "match",
          relatedItemCode: jsonItem.id,
        });
      }
    }

    return res.status(201).json({ item: item.toJSON() });
  } catch (err) {
    return next(err);
  }
});

router.patch("/:id", requireAuth, async (req, res, next) => {
  try {
    const doc = await findItemByParam(req.params.id);
    if (!doc) {
      throw new HttpError(404, "Item not found");
    }

    const isStaff = req.user.role === "staff";
    const isOwner = doc.reportedBy.toString() === req.user._id.toString();

    if (!isStaff && (!isOwner || doc.kind !== "lost")) {
      throw new HttpError(403, "You do not have permission to edit this item");
    }

    const changes = updateItemSchema.parse(req.body);
    if (!isStaff && changes.status !== undefined) {
      throw new HttpError(403, "Only staff can update item statuses");
    }
    if (changes.status !== undefined) {
      const allowed = doc.kind === "lost" ? LOST_STATUSES : FOUND_STATUSES;
      if (!allowed.includes(changes.status)) {
        throw new HttpError(400, `Invalid status for ${doc.kind} item`);
      }
    }

    Object.assign(doc, changes);
    await doc.save();

    return res.json({ item: doc.toJSON() });
  } catch (err) {
    return next(err);
  }
});

router.delete("/:id", requireAuth, async (req, res, next) => {
  try {
    const doc = await findItemByParam(req.params.id);
    if (!doc) {
      throw new HttpError(404, "Item not found");
    }

    const isStaff = req.user.role === "staff";
    const isOwner = doc.reportedBy.toString() === req.user._id.toString();
    if (!isStaff && !isOwner) {
      throw new HttpError(403, "You do not have permission to delete this item");
    }

    await Claim.deleteMany({ itemRef: doc._id });
    await doc.deleteOne();

    return res.json({ deleted: true, id: doc.code });
  } catch (err) {
    return next(err);
  }
});

export default router;

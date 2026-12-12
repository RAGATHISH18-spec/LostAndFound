import express from "express";
import { Item } from "../models/Item.js";
import { Claim } from "../models/Claim.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

const BASELINE_MONTHLY_REPORTS = [
  { month: "Jun", found: 18, returned: 12 },
  { month: "Jul", found: 24, returned: 16 },
  { month: "Aug", found: 19, returned: 14 },
  { month: "Sep", found: 31, returned: 23 },
  { month: "Oct", found: 28, returned: 21 },
  { month: "Nov", found: 35, returned: 27 },
];

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const [
      totalFound,
      availableFound,
      returnedFound,
      pendingClaims,
      userLostCount,
      userReturnedCount,
      foundItemsForMonths,
    ] = await Promise.all([
      Item.countDocuments({ kind: "found" }),
      Item.countDocuments({ kind: "found", status: "Available" }),
      Item.countDocuments({ kind: "found", status: "Returned" }),
      Claim.countDocuments(
        req.user.role === "staff"
          ? { status: "Pending" }
          : { claimant: req.user._id, status: "Pending" }
      ),
      Item.countDocuments({ kind: "lost", reportedBy: req.user._id }),
      Item.countDocuments({
        kind: "lost",
        reportedBy: req.user._id,
        status: "Returned",
      }),
      Item.find({ kind: "found" }).select("date status"),
    ]);

    const monthMap = new Map(
      BASELINE_MONTHLY_REPORTS.map((entry) => [entry.month, { ...entry }])
    );
    for (const item of foundItemsForMonths) {
      if (!item.date) continue;
      const parsed = new Date(`${item.date}T12:00:00`);
      if (Number.isNaN(parsed.getTime())) continue;
      const label = parsed.toLocaleDateString("en-US", { month: "short" });
      if (!monthMap.has(label)) {
        monthMap.set(label, { month: label, found: 0, returned: 0 });
      }
      const bucket = monthMap.get(label);
      bucket.found += 1;
      if (item.status === "Returned") bucket.returned += 1;
    }

    return res.json({
      stats: {
        totalFound,
        availableFound,
        returnedFound,
        pendingClaims,
        userLostCount,
        userReturnedCount,
      },
      monthlyReports: Array.from(monthMap.values()),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;

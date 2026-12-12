import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import multer from "multer";
import { HttpError, requireAuth } from "../middleware/auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const uploadsDir = path.resolve(__dirname, "../../uploads");

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || ".png").toLowerCase();
    const safeExt = /^[a-z0-9.]+$/.test(ext) ? ext : ".png";
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype?.startsWith("image/")) {
      return cb(new HttpError(400, "Choose an image file"));
    }
    return cb(null, true);
  },
});

const router = express.Router();

router.post("/", requireAuth, upload.single("image"), (req, res, next) => {
  if (!req.file) {
    return next(new HttpError(400, "No image file provided"));
  }
  const baseUrl = `${req.protocol}://${req.get("host")}`;
  return res.status(201).json({
    url: `${baseUrl}/uploads/${req.file.filename}`,
    path: `/uploads/${req.file.filename}`,
  });
});

export default router;

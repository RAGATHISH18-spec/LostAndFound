import { ZodError } from "zod";
import { HttpError } from "./auth.js";

export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({
      message: err.message,
      ...(err.details ? { errors: err.details } : {}),
    });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      message: err.issues[0]?.message || "Invalid request payload",
      errors: err.issues,
    });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    return res.status(409).json({
      message: `An entry with this ${field} already exists`,
    });
  }

  if (err?.name === "ValidationError") {
    const first = Object.values(err.errors || {})[0];
    return res.status(400).json({
      message: first?.message || "Validation failed",
    });
  }

  if (err?.name === "MulterError") {
    return res.status(400).json({
      message:
        err.code === "LIMIT_FILE_SIZE"
          ? "Image must be smaller than 5MB"
          : err.message,
    });
  }

  console.error("Unhandled server error:", err);
  return res.status(500).json({ message: "Internal server error" });
}

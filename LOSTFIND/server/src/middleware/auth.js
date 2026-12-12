import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function signAuthToken(user) {
  return jwt.sign(
    { sub: user._id?.toString?.() ?? user.id, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export function verifyAuthToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

async function resolveUserFromHeader(authHeader) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  const payload = verifyAuthToken(token);
  return User.findById(payload.sub);
}

export async function requireAuth(req, _res, next) {
  try {
    const user = await resolveUserFromHeader(req.headers.authorization);
    if (!user) {
      return next(new HttpError(401, "Authentication required"));
    }
    req.user = user;
    return next();
  } catch {
    return next(new HttpError(401, "Invalid or expired session token"));
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const user = await resolveUserFromHeader(req.headers.authorization);
    if (user) req.user = user;
  } catch {
    // Ignore invalid optional token and continue unauthenticated
  }
  return next();
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new HttpError(401, "Authentication required"));
    }
    if (!roles.includes(req.user.role)) {
      return next(new HttpError(403, "You do not have permission for this action"));
    }
    return next();
  };
}

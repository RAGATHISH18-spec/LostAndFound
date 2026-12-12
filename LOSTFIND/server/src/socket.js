import { Server } from "socket.io";
import { verifyAuthToken } from "./middleware/auth.js";
import { env } from "./config/env.js";

export function createSocketServer(httpServer) {
  const allowedOrigins = env.clientUrl
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins.length ? allowedOrigins : "*",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next();
    try {
      const payload = verifyAuthToken(token);
      socket.userId = payload.sub;
      socket.userRole = payload.role;
    } catch {
      // Allow anonymous socket connection without joining user room
    }
    return next();
  });

  io.on("connection", (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }
    if (socket.userRole) {
      socket.join(`role:${socket.userRole}`);
    }
  });

  return io;
}

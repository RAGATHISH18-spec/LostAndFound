import axios from "axios";
import { io } from "socket.io-client";

export const hasApiConfig = Boolean(import.meta.env.VITE_API_URL);

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("campusfind-token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function connectNotifications(onNotification) {
  const socketUrl = import.meta.env.VITE_SOCKET_URL;
  if (!socketUrl) return () => {};
  const socket = io(socketUrl, { autoConnect: true });
  socket.on("notification", onNotification);
  return () => socket.disconnect();
}

export async function fetchItems(params) {
  const response = await api.get("/items", { params });
  return response.data;
}

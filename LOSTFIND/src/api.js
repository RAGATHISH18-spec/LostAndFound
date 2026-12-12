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
  const token = localStorage.getItem("campusfind-token");
  const socket = io(socketUrl, {
    autoConnect: true,
    auth: token ? { token } : undefined,
  });
  socket.on("notification", onNotification);
  return () => socket.disconnect();
}

export async function loginUser(payload) {
  const { data } = await api.post("/auth/login", payload);
  return data;
}

export async function registerUser(payload) {
  const { data } = await api.post("/auth/register", payload);
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await api.get("/auth/me");
  return data.user;
}

export async function updateUserProfile(payload) {
  const { data } = await api.patch("/auth/me", payload);
  return data.user;
}

export async function requestPasswordReset(payload) {
  const { data } = await api.post("/auth/forgot-password", payload);
  return data;
}

export async function submitPasswordReset(payload) {
  const { data } = await api.post("/auth/reset-password", payload);
  return data;
}

export async function fetchItems(params) {
  const response = await api.get("/items", { params });
  return response.data;
}

export async function fetchItemById(id) {
  const { data } = await api.get(`/items/${id}`);
  return data.item;
}

export async function fetchMatches() {
  const { data } = await api.get("/items/matches");
  return data.items;
}

export async function createItem(payload) {
  const { data } = await api.post("/items", payload);
  return data.item;
}

export async function updateItem(id, payload) {
  const { data } = await api.patch(`/items/${id}`, payload);
  return data.item;
}

export async function deleteItem(id) {
  const { data } = await api.delete(`/items/${id}`);
  return data;
}

export async function fetchClaims() {
  const { data } = await api.get("/claims");
  return data.claims;
}

export async function createClaim(payload) {
  const { data } = await api.post("/claims", payload);
  return data;
}

export async function updateClaimStatus(id, status) {
  const { data } = await api.patch(`/claims/${id}`, { status });
  return data;
}

export async function fetchNotifications() {
  const { data } = await api.get("/notifications");
  return data.notifications;
}

export async function markNotificationRead(id) {
  const { data } = await api.patch(`/notifications/${id}/read`);
  return data.notification;
}

export async function markAllNotificationsRead() {
  const { data } = await api.patch("/notifications/read-all");
  return data;
}

export async function fetchDashboard() {
  const { data } = await api.get("/dashboard");
  return data;
}

export async function uploadImageFile(file) {
  const formData = new FormData();
  formData.append("image", file);
  const { data } = await api.post("/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.url;
}

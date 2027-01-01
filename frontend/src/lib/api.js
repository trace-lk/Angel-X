import axios from "axios";
import toast from "react-hot-toast";
import { useAuthStore } from "@/store/authStore";
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? "http://localhost:5000/api" : "");
export const SERVER_BASE_URL = import.meta.env.VITE_SERVER_BASE_URL || (import.meta.env.DEV ? "http://localhost:5000" : "");
export const api = axios.create({
    baseURL: API_BASE_URL,
});
api.interceptors.request.use((config) => {
    const token = useAuthStore.getState().token;
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});
api.interceptors.response.use((response) => response, (error) => {
    if (error.response?.status === 401 && useAuthStore.getState().isAuthenticated) {
        useAuthStore.getState().logout();
        toast.error("Your session has expired. Please sign in again.", { id: "session-expired" });
    }
    return Promise.reject(error);
});
export const fileUrl = (path) => {
    if (!path)
        return "";
    if (path.startsWith("http"))
        return path;
    return `${SERVER_BASE_URL}${path}`;
};
export const safeHref = (url) => {
    if (!url)
        return undefined;
    const trimmed = String(url).trim();
    if (!trimmed)
        return undefined;
    try {
        const parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
        return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : undefined;
    } catch {
        return undefined;
    }
};
export const getErrorMessage = (error, fallback = "Something went wrong") => {
    if (axios.isAxiosError(error)) {
        const data = error.response?.data;
        if (data?.message) return data.message;
        if (data?.error) return data.error;
        if (Array.isArray(data?.errors) && data.errors.length > 0) {
            return data.errors.map((e) => e.msg || e.message).join(", ");
        }
        if (error.message && error.message !== "Network Error") return error.message;
        if (error.message === "Network Error") {
            return import.meta.env.DEV
                ? "Cannot reach backend server. Please make sure the backend is running on port 5000."
                : "Cannot reach the backend server. Please try again in a moment.";
        }
    }
    return fallback;
};

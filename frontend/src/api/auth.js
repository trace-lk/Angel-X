import { api } from "@/lib/api";
export const login = (email, password) => api.post("/auth/login", { email, password }).then((r) => r.data);
export const registerStartup = (formData) => api
    .post("/auth/register/startup", formData, {
    headers: { "Content-Type": "multipart/form-data" },
})
    .then((r) => r.data);
export const registerInvestor = (payload) => api.post("/auth/register/investor", payload).then((r) => r.data);
export const forgotPassword = (email) => api.post("/auth/forgot-password", { email }).then((r) => r.data);
export const resendResetOtp = (email) => api.post("/auth/resend-otp", { email }).then((r) => r.data);
export const verifyResetOtp = (email, otp) => api.post("/auth/verify-reset-otp", { email, otp }).then((r) => r.data);
export const resetPassword = (token, password, email) => api.post("/auth/reset-password", { token, password, ...(email ? { email } : {}) }).then((r) => r.data);
export const getMe = () => api.get("/me").then((r) => r.data);
export const changePassword = (currentPassword, newPassword) => api.put("/auth/change-password", { currentPassword, newPassword }).then((r) => r.data);
export const getMyApplication = () => api.get("/auth/application").then((r) => r.data);
export const replyToApplication = (message) => api.put("/auth/application", { message }).then((r) => r.data);

import { api } from "@/lib/api";
export const getMyProfile = () => api.get("/profile/me").then((r) => r.data);
export const createStartupProfile = (data) => api.post("/profile/startup", data).then((r) => r.data);
export const updateStartupProfile = (data) => api.put("/profile/startup", data).then((r) => r.data);
export const createInvestorProfile = (data) => api.post("/profile/investor", data).then((r) => r.data);
export const updateInvestorProfile = (data) => api.put("/profile/investor", data).then((r) => r.data);

import { api } from "@/lib/api";
export const getAllInvestors = () => api.get("/investors").then((r) => r.data);
export const getInvestorDirectory = (filters = {}) => api.get("/investors/directory", { params: filters }).then((r) => r.data);
export const getInvestorById = (id) => api.get(`/investors/${id}`).then((r) => r.data);
export const updateInvestorAdmin = (id, data) => api.put(`/investors/${id}`, data).then((r) => r.data);

import { api } from "@/lib/api";
export const getMyInvestments = () => api.get("/investments/mine").then((r) => r.data);
export const getAllInvestments = (params = {}) => api.get("/investments", { params }).then((r) => r.data);
export const createInvestment = (data) => api.post("/investments", data).then((r) => r.data);
export const updateInvestment = (id, data) => api.put(`/investments/${id}`, data).then((r) => r.data);

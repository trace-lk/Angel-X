import { api } from "@/lib/api";

export const getMyOpportunities = () => api.get("/opportunities/mine").then((response) => response.data);
export const getAllOpportunities = (status) =>
    api.get("/opportunities", { params: status ? { status } : {} }).then((response) => response.data);
export const addOpportunityUpdate = (id, payload) =>
    api.post(`/opportunities/${id}/updates`, payload).then((response) => response.data);

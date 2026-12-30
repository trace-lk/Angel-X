import { api } from "@/lib/api";
export const getAllStartups = () => api.get("/startups").then((r) => r.data);
export const getStartupApplicantDirectory = () => api.get("/startups/applicants").then((r) => r.data);
export const getStartupDirectory = (filters = {}) => api.get("/startups/directory", { params: filters }).then((r) => r.data);
export const getStartupById = (id, category) => api.get(`/startups/${id}`, { params: category ? { category } : {} }).then((r) => r.data);
export const updateStartupAdmin = (id, data) => api.put(`/startups/${id}`, data).then((r) => r.data);

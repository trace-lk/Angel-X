import { api } from "@/lib/api";
export const getMyCohorts = () => api.get("/cohorts").then((r) => r.data);
export const getMyCohortById = (id) => api.get(`/cohorts/${id}`).then((r) => r.data);
export const getAdminCohorts = () => api.get("/admin/cohorts").then((r) => r.data);
export const getAdminCohortById = (id) => api.get(`/admin/cohorts/${id}`).then((r) => r.data);
export const createCohort = (data) => api.post("/admin/cohorts", data).then((r) => r.data);
export const updateCohort = (id, data) => api.put(`/admin/cohorts/${id}`, data).then((r) => r.data);
export const addStartupToCohort = (cohortId, startupId) => api.post(`/admin/cohorts/${cohortId}/startups/${startupId}`).then((r) => r.data);
export const addInvestorToCohort = (cohortId, investorId) => api.post(`/admin/cohorts/${cohortId}/investors/${investorId}`).then((r) => r.data);

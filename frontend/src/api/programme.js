import { api } from "@/lib/api";

export const getStartupEvaluations = (status) =>
    api.get("/admin/evaluations", { params: status ? { status } : {} }).then((response) => response.data);
export const getStartupEvaluation = (startupId) =>
    api.get(`/admin/startups/${startupId}/evaluation`).then((response) => response.data);
export const saveStartupEvaluation = (startupId, payload) =>
    api.put(`/admin/startups/${startupId}/evaluation`, payload).then((response) => response.data);
export const requestStartupInformation = (startupId, message) =>
    api.post(`/admin/startups/${startupId}/request-information`, { message }).then((response) => response.data);
export const getAllPitchSubmissions = (status) =>
    api.get("/admin/pitches", { params: status ? { status } : {} }).then((response) => response.data);
export const reviewPitchSubmission = (id, payload) =>
    api.put(`/admin/pitches/${id}/review`, payload).then((response) => response.data);
export const getMyPitchSubmissions = () =>
    api.get("/startups/pitches/mine").then((response) => response.data);
export const submitPitch = (formData) =>
    api.post("/startups/pitches", formData, { headers: { "Content-Type": "multipart/form-data" } }).then((response) => response.data);
export const getMyEvaluationStatus = () => api.get("/startups/evaluation/mine").then((response) => response.data);
export const replyToEvaluation = (message) => api.put("/startups/evaluation/reply", { message }).then((response) => response.data);
export const getMyInvestmentSuccess = () =>
    api.get("/startups/investment-success").then(response => response.data);
export const updateMyInvestmentSuccess = (secured, summary) =>
    api.put("/startups/investment-success", { secured, summary }).then(response => response.data);

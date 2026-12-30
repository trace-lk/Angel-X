import { api } from "@/lib/api";
export const getMyConnections = () => api.get("/connections/mine").then((r) => r.data);
export const getAllConnections = (status) => api.get("/connections/all", { params: status ? { status } : {} }).then((r) => r.data);
export const createConnectionRequest = (target, reason, source, investorConsent) =>
    api.post("/connections", { target, reason, source, investor_consent: investorConsent }).then((r) => r.data);
export const createCohortContactRequest = (cohortApplication, reason, investorConsent) =>
    api.post("/connections", {
        cohort_application: cohortApplication,
        reason,
        source: "ANGEL_X",
        investor_consent: investorConsent,
    }).then((r) => r.data);
export const recordStartupConsent = (id, consent) =>
    api.put(`/connections/${id}/consent`, { consent }).then((r) => r.data);
export const requestInvestorContact = (id) =>
    api.put(`/connections/${id}/contact-request`).then((r) => r.data);
export const approveConnection = (id) => api.put(`/connections/${id}/approve`).then((r) => r.data);
export const rejectConnection = (id) => api.put(`/connections/${id}/reject`).then((r) => r.data);

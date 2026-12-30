import { api } from "@/lib/api";
export const createInquiry = (formData) => api
    .post("/inquiries", formData, {
    headers: { "Content-Type": "multipart/form-data" },
})
    .then((r) => r.data);
export const getMyInquiries = () => api.get("/inquiries/mine").then((r) => r.data);
export const getSharedInquiries = () => api.get("/inquiries/shared").then((r) => r.data);
export const getAllInquiries = (status) => api.get("/inquiries", { params: status ? { status } : {} }).then((r) => r.data);
export const getInquiry = (id) => api.get(`/inquiries/${id}`).then((r) => r.data);
export const respondToInquiry = (id, message, status) => api.put(`/inquiries/${id}/respond`, { message, status }).then((r) => r.data);
export const shareInquiryWithInvestors = (id) => api.put(`/inquiries/${id}/share`).then((r) => r.data);
export const rejectInquiryWithFeedback = (id, feedback) => api.put(`/inquiries/${id}/reject`, { feedback }).then((r) => r.data);
export const respondAsInvestorToInquiry = (id, message) => api.post(`/inquiries/${id}/investor-respond`, { message }).then((r) => r.data);
export const updateInquiryStatus = (id, status) => api.put(`/inquiries/${id}/status`, { status }).then((r) => r.data);

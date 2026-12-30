import { api } from "@/lib/api";
export const getMyDocuments = (category) => api.get("/documents/mine", { params: category ? { category } : {} }).then((r) => r.data);
export const getAllDocuments = (category) => api.get("/documents/all", { params: category ? { category } : {} }).then((r) => r.data);
export const getDocument = (id) => api.get(`/documents/${id}`).then((r) => r.data);
export const uploadDocument = (formData) => api
    .post("/documents", formData, {
    headers: { "Content-Type": "multipart/form-data" },
})
    .then((r) => r.data);
export const signDocument = (id) => api.put(`/documents/${id}/sign`).then((r) => r.data);
export const shareDocument = (id, visible_to) => api.put(`/documents/${id}/share`, { visible_to }).then((r) => r.data);
export const reviewDocument = (id, payload) => api.put(`/documents/${id}/review`, payload).then((r) => r.data);

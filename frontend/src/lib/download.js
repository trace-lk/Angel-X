import { api } from "@/lib/api";

const fetchFile = async (url) => {
    const response = await api.get(url, { responseType: "blob" });
    return URL.createObjectURL(response.data);
};

export const openFile = async (url) => {
    const tab = window.open("about:blank", "_blank");
    try {
        const objectUrl = await fetchFile(url);
        if (tab) {
            tab.location.href = objectUrl;
            window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
        } else {
            URL.revokeObjectURL(objectUrl);
            throw new Error("Allow pop-ups to view this file");
        }
    } catch (error) {
        if (tab) tab.close();
        throw error;
    }
};

export const downloadFile = async (url, filename) => {
    const objectUrl = await fetchFile(url);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename || "document";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
};

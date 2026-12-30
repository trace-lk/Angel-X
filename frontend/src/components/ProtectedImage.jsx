import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { api, fileUrl, getErrorMessage, SERVER_BASE_URL } from "@/lib/api";

const missingImageSources = new Set();

export const ProtectedImage = ({ src, alt, className, fallback = "" }) => {
    const [imageUrl, setImageUrl] = useState("");
    useEffect(() => {
        let active = true;
        let objectUrl;
        const normalized = typeof src === "string" ? src.trim().replaceAll("\\", "/") : "";
        const resolved = /^uploads\//.test(normalized) ? `/${normalized}` : normalized;
        const applyFallback = () => {
            if (active) setImageUrl(fallback || "");
        };
        const load = async () => {
            if (!resolved) {
                applyFallback();
                return;
            }
            if (resolved.startsWith("/") && !resolved.startsWith("/uploads/")) {
                setImageUrl(resolved);
                return;
            }
            if (resolved.startsWith("blob:") || resolved.startsWith("data:") ||
                (/^https?:\/\//i.test(resolved) && !resolved.startsWith(`${SERVER_BASE_URL}/uploads/`))) {
                setImageUrl(resolved);
                return;
            }
            if (missingImageSources.has(resolved)) {
                applyFallback();
                return;
            }
            try {
                const response = await api.get(fileUrl(resolved), { responseType: "blob" });
                objectUrl = URL.createObjectURL(response.data);
                if (active) setImageUrl(objectUrl);
                else URL.revokeObjectURL(objectUrl);
            } catch (error) {
                if (active) {
                    if (error.response?.status === 404) {
                        missingImageSources.add(resolved);
                    } else if (!fallback) {
                        toast.error(getErrorMessage(error, "Unable to load image"));
                    }
                    setImageUrl(fallback || "");
                }
            }
        };
        load();
        return () => {
            active = false;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [src, fallback]);
    return imageUrl ? (
        <img
            src={imageUrl}
            alt={alt}
            className={className}
            onError={() => {
                if (fallback && imageUrl !== fallback) setImageUrl(fallback);
            }}
        />
    ) : null;
};

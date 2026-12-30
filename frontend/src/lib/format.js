import { format, formatDistanceToNow } from "date-fns";
export const formatDate = (value, pattern = "d MMM yyyy") => {
    if (!value)
        return "—";
    try {
        return format(new Date(value), pattern);
    }
    catch {
        return "—";
    }
};
export const formatDateTime = (value) => {
    if (!value)
        return "—";
    try {
        return format(new Date(value), "d MMM yyyy, h:mm a");
    }
    catch {
        return "—";
    }
};
export const timeAgo = (value) => {
    if (!value)
        return "";
    try {
        return formatDistanceToNow(new Date(value), { addSuffix: true });
    }
    catch {
        return "";
    }
};
export const formatCurrency = (amount, currency = "LKR") => {
    if (amount === undefined || amount === null)
        return "—";
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
    }).format(amount);
};
export const formatLabel = (value) => {
    if (!value)
        return "—";
    return value
        .toLowerCase()
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
};

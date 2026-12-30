import { cn } from "@/lib/cn";
const toneClasses = {
    neutral: "bg-slate-100 text-slate-700",
    primary: "bg-primary-50 text-primary-700",
    success: "bg-success-50 text-success-700",
    warning: "bg-warning-50 text-warning-700",
    danger: "bg-danger-50 text-danger-700",
    info: "bg-info-50 text-info-600",
};
export const Badge = ({ children, tone = "neutral", dot, className, }) => (<span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium", toneClasses[tone], className)}>
    {dot && <span className={cn("size-1.5 rounded-full", `bg-current`)}/>}
    {children}
  </span>);
const statusTone = {
    PENDING: "warning",
    PENDING_SIGNATURE: "warning",
    APPROVED: "success",
    ACCEPTED: "success",
    SIGNED: "success",
    ACTIVE: "success",
    COMPLETED: "success",
    RESPONDED: "success",
    REGISTERED: "success",
    ATTENDED: "success",
    REJECTED: "danger",
    CLOSED: "neutral",
    SUSPENDED: "danger",
    CANCELLED: "danger",
    ABSENT: "danger",
    IN_PROGRESS: "info",
    SHARED_WITH_INVESTORS: "primary",
    UPCOMING: "info",
    ONGOING: "info",
    DISCUSSION: "info",
    NEGOTIATION: "warning",
    AGREEMENT: "info",
    INVITED: "neutral",
};
export const StatusBadge = ({ status }) => {
    const tone = statusTone[status] || "neutral";
    const label = status
        .toLowerCase()
        .split("_")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
    return <Badge tone={tone} dot>{label}</Badge>;
};
const stageLabels = {
    IDEA: "Idea",
    POC_READY: "POC Ready",
    MVP_READY: "MVP Ready",
    PRODUCT_READY: "Product Ready",
    MARKET_READY: "Market Ready",
    UP_AND_RUNNING: "Up & Running",
    SCALING: "Scaling",
};
export const StageBadge = ({ stage }) => {
    if (!stage)
        return <Badge tone="neutral">Not set</Badge>;
    return <Badge tone="primary">{stageLabels[stage] || stage}</Badge>;
};

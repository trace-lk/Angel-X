import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";
const toneConfig = {
    info: { classes: "bg-info-50 text-info-600 border-info-100", icon: <Info className="size-5"/> },
    success: { classes: "bg-success-50 text-success-700 border-success-50", icon: <CheckCircle2 className="size-5"/> },
    warning: { classes: "bg-warning-50 text-warning-700 border-warning-50", icon: <AlertTriangle className="size-5"/> },
    danger: { classes: "bg-danger-50 text-danger-700 border-danger-50", icon: <XCircle className="size-5"/> },
};
export const Alert = ({ tone = "info", title, children, className, }) => {
    const config = toneConfig[tone];
    return (<div className={cn("flex items-start gap-3 rounded-lg border p-4 text-sm", config.classes, className)}>
      <span className="mt-0.5 shrink-0">{config.icon}</span>
      <div>
        {title && <p className="font-medium">{title}</p>}
        {children && <div className="mt-0.5 text-sm opacity-90">{children}</div>}
      </div>
    </div>);
};

import { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
const sizeClasses = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
};
export const Modal = ({ open, onClose, title, description, children, footer, size = "md" }) => {
    useEffect(() => {
        if (!open)
            return;
        const onKey = (e) => {
            if (e.key === "Escape")
                onClose();
        };
        document.addEventListener("keydown", onKey);
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = "";
        };
    }, [open, onClose]);
    if (!open)
        return null;
    return (<div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose}/>
      <div className={cn("relative w-full rounded-xl bg-white shadow-xl", "max-h-[90vh] overflow-y-auto", sizeClasses[size])} role="dialog" aria-modal="true">
        {title && (<div className="flex items-start justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
            <div className="min-w-0">
              <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
              {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
            </div>
            <button onClick={onClose} className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Close">
              <X className="size-5"/>
            </button>
          </div>)}
        <div className="p-4 sm:p-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 p-4 sm:gap-3 sm:p-5">{footer}</div>}
      </div>
    </div>);
};

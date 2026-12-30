import { forwardRef } from "react";
import { cn } from "@/lib/cn";
export const Textarea = forwardRef(({ className, label, error, hint, id, rows = 4, ...props }, ref) => {
    const inputId = id || props.name;
    return (<div className="w-full">
        {label && (<label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-slate-700">
            {label}
            {props.required && <span className="text-danger-600"> *</span>}
          </label>)}
        <textarea ref={ref} id={inputId} rows={rows} className={cn("w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900", "placeholder:text-slate-400 outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-100", error && "border-danger-500 focus:border-danger-500 focus:ring-danger-100", className)} {...props}/>
        {error && <p className="mt-1 text-xs text-danger-600">{error}</p>}
        {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>);
});
Textarea.displayName = "Textarea";

import { forwardRef } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
export const Select = forwardRef(({ className, label, error, hint, options, placeholder, id, ...props }, ref) => {
    const inputId = id || props.name;
    return (<div className="w-full">
        {label && (<label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-slate-700">
            {label}
            {props.required && <span className="text-danger-600"> *</span>}
          </label>)}
        <div className="relative">
          <select ref={ref} id={inputId} className={cn("h-10 w-full appearance-none rounded-lg border border-slate-300 bg-white px-3 pr-9 text-sm text-slate-900", "outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-100", error && "border-danger-500", className)} {...props}>
            {placeholder && (<option value="" disabled={props.required}>
                {placeholder}
              </option>)}
            {options.map((opt) => (<option key={opt.value} value={opt.value}>
                {opt.label}
              </option>))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"/>
        </div>
        {error && <p className="mt-1 text-xs text-danger-600">{error}</p>}
        {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>);
});
Select.displayName = "Select";

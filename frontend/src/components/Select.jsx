import { forwardRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
export const Select = forwardRef(({ className, label, error, hint, options, placeholder, id, validate, onBlur, onChange, ...props }, ref) => {
    const [touched, setTouched] = useState(false);
    const [validationError, setValidationError] = useState("");
    const inputId = id || props.name;
    const validateSelect = (select) => {
        select.setCustomValidity("");
        const message = validate?.(select.value) || select.validationMessage;
        select.setCustomValidity(message);
        setValidationError(message);
    };
    const fieldError = error || validationError;
    return (<div className="w-full">
        {label && (<label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-slate-700">
            {label}
            {props.required && <span className="text-danger-600"> *</span>}
          </label>)}
        <div className="relative">
          <select ref={ref} id={inputId} className={cn("h-10 w-full appearance-none rounded-lg border border-slate-300 bg-white px-3 pr-9 text-sm text-slate-900", "outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-100", fieldError && "border-danger-500", className)} {...props}
            onBlur={(event) => { setTouched(true); validateSelect(event.currentTarget); onBlur?.(event); }}
            onChange={(event) => { onChange?.(event); if (touched) validateSelect(event.currentTarget); }}>
            {placeholder && (<option value="" disabled={props.required}>
                {placeholder}
              </option>)}
            {options.map((opt) => (<option key={opt.value} value={opt.value}>
                {opt.label}
              </option>))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"/>
        </div>
        {fieldError && <p className="mt-1 text-xs text-danger-600">{fieldError}</p>}
        {hint && !fieldError && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>);
});
Select.displayName = "Select";

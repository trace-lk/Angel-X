import { forwardRef, useState } from "react";
import { cn } from "@/lib/cn";
export const Textarea = forwardRef(({ className, label, error, hint, id, rows = 4, validate, onBlur, onChange, ...props }, ref) => {
    const [touched, setTouched] = useState(false);
    const [validationError, setValidationError] = useState("");
    const inputId = id || props.name;
    const validateTextarea = (textarea) => {
        textarea.setCustomValidity("");
        const message = validate?.(textarea.value) || textarea.validationMessage;
        textarea.setCustomValidity(message);
        setValidationError(message);
    };
    const fieldError = error || validationError;
    return (<div className="w-full">
        {label && (<label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-slate-700">
            {label}
            {props.required && <span className="text-danger-600"> *</span>}
          </label>)}
        <textarea ref={ref} id={inputId} rows={rows} className={cn("w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900", "placeholder:text-slate-400 outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-100", fieldError && "border-danger-500 focus:border-danger-500 focus:ring-danger-100", className)} {...props}
          onBlur={(event) => { setTouched(true); validateTextarea(event.currentTarget); onBlur?.(event); }}
          onChange={(event) => { onChange?.(event); if (touched) validateTextarea(event.currentTarget); }}/>
        {fieldError && <p className="mt-1 text-xs text-danger-600">{fieldError}</p>}
        {hint && !fieldError && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>);
});
Textarea.displayName = "Textarea";

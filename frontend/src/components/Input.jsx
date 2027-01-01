import { forwardRef, useState } from "react";
import { cn } from "@/lib/cn";
export const Input = forwardRef(({ className, label, error, hint, icon, rightElement, id, validate, onBlur, onChange, ...props }, ref) => {
    const [touched, setTouched] = useState(false);
    const [validationError, setValidationError] = useState("");
    const inputId = id || props.name;
    const validateInput = (input) => {
        input.setCustomValidity("");
        const message = validate?.(input.value) || input.validationMessage;
        input.setCustomValidity(message);
        setValidationError(message);
    };
    const fieldError = error || validationError;
    return (<div className="w-full">
        {label && (<label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-slate-700">
            {label}
            {props.required && <span className="text-danger-600"> *</span>}
          </label>)}
        <div className="relative">
          {icon && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">{icon}</span>}
          <input ref={ref} id={inputId} className={cn("h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400", "border-slate-300 outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-100", fieldError && "border-danger-500 focus:border-danger-500 focus:ring-danger-100", icon && "pl-10", rightElement && "pr-11", className)} {...props}
            onBlur={(event) => { setTouched(true); validateInput(event.currentTarget); onBlur?.(event); }}
            onChange={(event) => { onChange?.(event); if (touched) validateInput(event.currentTarget); }}/>
          {rightElement && <span className="absolute right-2 top-1/2 -translate-y-1/2">{rightElement}</span>}
        </div>
        {fieldError && <p className="mt-1 text-xs text-danger-600">{fieldError}</p>}
        {hint && !fieldError && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>);
});
Input.displayName = "Input";

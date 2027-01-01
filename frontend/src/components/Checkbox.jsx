import { forwardRef, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
export const Checkbox = forwardRef(({ className, label, id, error, onBlur, onChange, ...props }, ref) => {
    const [touched, setTouched] = useState(false);
    const [validationError, setValidationError] = useState("");
    const inputId = id || props.name;
    const fieldError = error || validationError;
    const validateCheckbox = (input) => {
        input.setCustomValidity("");
        const message = input.validationMessage;
        input.setCustomValidity(message);
        setValidationError(message);
    };
    return (<div className="w-full">
      <label htmlFor={inputId} className={cn("flex cursor-pointer items-center gap-2 select-none", className)}>
      <span className="relative inline-flex size-[18px] shrink-0 items-center justify-center">
        <input ref={ref} type="checkbox" id={inputId} className="peer sr-only" {...props}
          onBlur={(event) => { setTouched(true); validateCheckbox(event.currentTarget); onBlur?.(event); }}
          onChange={(event) => { onChange?.(event); if (touched) validateCheckbox(event.currentTarget); }}/>
        <span className="absolute inset-0 rounded-md border border-slate-300 bg-white peer-checked:border-primary-700 peer-checked:bg-primary-700 peer-focus-visible:ring-2 peer-focus-visible:ring-primary-200"/>
        <Check className="relative z-10 size-3 text-white opacity-0 peer-checked:opacity-100"/>
      </span>
      {label && <span className="text-sm text-slate-700">{label}</span>}
      </label>
      {fieldError && <p className="ml-7 mt-1 text-xs text-danger-600">{fieldError}</p>}
    </div>);
});
Checkbox.displayName = "Checkbox";

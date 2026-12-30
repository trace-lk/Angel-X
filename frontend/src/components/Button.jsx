import { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
const variantClasses = {
    primary: "bg-primary-700 text-white hover:bg-primary-800 focus-visible:outline-primary-700 disabled:bg-primary-300",
    secondary: "bg-white text-primary-800 border border-slate-200 hover:bg-slate-50 focus-visible:outline-primary-700",
    outline: "bg-transparent text-primary-700 border border-primary-300 hover:bg-primary-50 focus-visible:outline-primary-700",
    ghost: "bg-transparent text-slate-600 hover:bg-slate-100 focus-visible:outline-slate-400",
    danger: "bg-danger-600 text-white hover:bg-danger-700 focus-visible:outline-danger-600 disabled:bg-danger-300",
};
const sizeClasses = {
    sm: "h-8 px-3 text-sm gap-1.5",
    md: "h-10 px-4 text-sm gap-2",
    lg: "h-12 px-6 text-base gap-2",
};
export const Button = forwardRef(({ className, variant = "primary", size = "md", loading, fullWidth, disabled, children, ...props }, ref) => {
    return (<button ref={ref} className={cn("inline-flex items-center justify-center rounded-lg font-medium transition-colors duration-150", "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2", "disabled:cursor-not-allowed disabled:opacity-70", variantClasses[variant], sizeClasses[size], fullWidth && "w-full", className)} disabled={disabled || loading} {...props}>
        {loading && <Loader2 className="size-4 animate-spin"/>}
        {children}
      </button>);
});
Button.displayName = "Button";

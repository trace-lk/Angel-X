import { cn } from "@/lib/cn";

export const Card = ({ className, hoverable, ...props }) => {
  const hasBg = className && /\bbg-/.test(className);
  const hasBorder = className && /\bborder-/.test(className);

  return (
    <div
      className={cn(
        "rounded-xl shadow-[var(--shadow-card)]",
        !hasBorder && "border border-slate-200",
        !hasBg && "bg-white",
        hoverable && "transition-shadow hover:shadow-[var(--shadow-card-hover)]",
        className
      )}
      {...props}
    />
  );
};

export const CardHeader = ({ title, subtitle, action, className }) => (
  <div
    className={cn(
      "flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-5",
      className
    )}
  >
    <div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
    </div>
    {action}
  </div>
);

export const CardBody = ({ className, ...props }) => (
  <div className={cn("p-5", className)} {...props} />
);

export const StatCard = ({ label, value, icon, hint }) => (
  <Card className="stat-card p-5">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className="mt-2 text-2xl font-semibold text-primary-950">{value}</p>
        {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
      </div>
      {icon && (
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
          {icon}
        </div>
      )}
    </div>
  </Card>
);

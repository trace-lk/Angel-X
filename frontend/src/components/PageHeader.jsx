export const PageHeader = ({ title, subtitle, action, }) => (<div className="page-heading mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
    {action && <div className="flex shrink-0 gap-2">{action}</div>}
  </div>);

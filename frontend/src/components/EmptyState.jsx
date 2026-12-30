import { Inbox } from "lucide-react";
export const EmptyState = ({ icon, title, description, action }) => (<div className="empty-state flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-14 text-center">
    <div className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
      {icon || <Inbox className="size-6"/>}
    </div>
    <h3 className="mt-4 text-sm font-semibold text-slate-800">{title}</h3>
    {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>);

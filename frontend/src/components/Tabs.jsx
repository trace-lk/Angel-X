import { cn } from "@/lib/cn";
export const Tabs = ({ tabs, value, onChange }) => (<div className="flex gap-1 overflow-x-auto border-b border-slate-200">
    {tabs.map((tab) => (<button key={tab.value} onClick={() => onChange(tab.value)} className={cn("relative flex shrink-0 items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors", value === tab.value ? "text-primary-700" : "text-slate-500 hover:text-slate-800")}>
        {tab.label}
        {tab.count !== undefined && (<span className={cn("rounded-full px-1.5 py-0.5 text-xs", value === tab.value ? "bg-primary-100 text-primary-700" : "bg-slate-100 text-slate-500")}>
            {tab.count}
          </span>)}
        {value === tab.value && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary-700"/>}
      </button>))}
  </div>);

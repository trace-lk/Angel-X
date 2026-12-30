import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { stageOptions } from "@/data/startupStages";
export const StageSelector = ({ value, onChange }) => (<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
    {stageOptions.map((option) => {
        const selected = value === option.value;
        return (<button type="button" key={option.value} onClick={() => onChange(option.value)} className={cn("relative rounded-xl border p-4 text-left transition-colors", selected ? "border-primary-600 bg-primary-50" : "border-slate-200 hover:border-primary-300 hover:bg-slate-50")}>
          {selected && <CheckCircle2 className="absolute right-3 top-3 size-5 text-primary-700"/>}
          <p className="text-sm font-semibold text-slate-900">{option.label}</p>
          <p className="mt-1 text-xs text-slate-500">{option.hint}</p>
        </button>);
    })}
  </div>);

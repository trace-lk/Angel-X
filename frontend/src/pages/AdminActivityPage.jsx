import { useEffect, useState } from "react";
import { History } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { formatDateTime } from "@/lib/format";
import { getAdminActivity } from "@/api/admin";
export const AdminActivityPage = () => {
    const [activity, setActivity] = useState(null);
    useEffect(() => {
        getAdminActivity().then((res) => setActivity(res.data));
    }, []);
    if (!activity)
        return <PageLoader />;
    return (<div>
      <PageHeader title="Admin Activity" subtitle="A log of administrative actions taken across the platform."/>

      {activity.length === 0 ? (<EmptyState icon={<History className="size-6"/>} title="No activity recorded yet"/>) : (<div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {activity.map((a) => (<div key={a._id} className="flex items-start justify-between gap-4 p-4">
              <div>
                <p className="text-sm font-medium text-slate-800">{a.action.replace(/_/g, " ")}</p>
                {a.details && <p className="mt-0.5 text-sm text-slate-500">{a.details}</p>}
                <p className="mt-1 text-xs text-slate-400">by {a.admin?.email}</p>
              </div>
              <span className="shrink-0 text-xs text-slate-400">{formatDateTime(a.createdAt)}</span>
            </div>))}
        </div>)}
    </div>);
};

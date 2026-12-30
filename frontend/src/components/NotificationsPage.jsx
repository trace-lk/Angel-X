import { useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import { getMyNotifications, markAllNotificationsRead, markNotificationRead } from "@/api/notifications";
export const NotificationsPage = () => {
    const [notifications, setNotifications] = useState(null);
    const load = () => getMyNotifications().then((res) => setNotifications(res.data));
    useEffect(() => {
        load();
    }, []);
    if (!notifications)
        return <PageLoader />;
    const unreadCount = notifications.filter((n) => !n.is_read).length;
    const handleMarkRead = async (id) => {
        setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, is_read: true } : n)));
        await markNotificationRead(id);
    };
    const handleMarkAll = async () => {
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
        await markAllNotificationsRead();
    };
    return (<div>
      <PageHeader title="Notifications" subtitle={unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}` : "You're all caught up."} action={unreadCount > 0 ? (<Button variant="secondary" onClick={handleMarkAll}>
              <CheckCheck className="size-4"/> Mark all as read
            </Button>) : undefined}/>

      {notifications.length === 0 ? (<EmptyState icon={<Bell className="size-6"/>} title="No notifications yet"/>) : (<div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {notifications.map((n) => (<button key={n._id} onClick={() => !n.is_read && handleMarkRead(n._id)} className={cn("flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-slate-50", !n.is_read && "bg-primary-50/40")}>
              {!n.is_read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary-600"/>}
              <div className={cn("flex-1", n.is_read && "pl-5")}>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-slate-800">{n.title}</p>
                  <span className="shrink-0 text-xs text-slate-400">{formatDateTime(n.createdAt)}</span>
                </div>
                {n.message && <p className="mt-1 text-sm text-slate-500">{n.message}</p>}
              </div>
            </button>))}
        </div>)}
    </div>);
};

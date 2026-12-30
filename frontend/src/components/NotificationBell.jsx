import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bell, CheckCheck, Clock } from "lucide-react";
import {
  getMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/api/notifications";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/cn";

export const NotificationBell = ({ basePath, isDark = true }) => {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const fetchNotifications = () => getMyNotifications();

  useEffect(() => {
    let active = true;
    const refresh = () => fetchNotifications()
      .then((res) => { if (active) setNotifications(res.data); })
      .catch(() => { /* The notification bell is non-critical. */ });
    refresh();
    const interval = setInterval(refresh, 60000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const handleMarkRead = async (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, is_read: true } : n))
    );
    try {
      await markNotificationRead(id);
    } catch {
      fetchNotifications().then((res) => setNotifications(res.data)).catch(() => {});
    }
  };

  const handleMarkAll = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    try {
      await markAllNotificationsRead();
    } catch {
      fetchNotifications().then((res) => setNotifications(res.data)).catch(() => {});
    }
  };

  return (
    <div className="relative" ref={ref}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => {
          const nextOpen = !open;
          setOpen(nextOpen);
          if (nextOpen) {
            setLoading(true);
            fetchNotifications()
              .then((res) => setNotifications(res.data))
              .catch(() => {})
              .finally(() => setLoading(false));
          }
        }}
        className={cn(
          "relative flex size-9 items-center justify-center rounded-full border transition-all duration-150 focus:outline-hidden",
          isDark
            ? open
              ? "border-primary-400 bg-primary-600/40 text-white shadow-xs"
              : "border-white/20 bg-white/10 text-white/90 hover:bg-white/20 hover:text-white"
            : open
            ? "border-primary-300 bg-primary-50 text-primary-700 shadow-2xs"
            : "border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
        )}
        aria-label="Notifications"
        title="View notifications"
      >
        <Bell className="size-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-danger-600 text-[10px] font-bold text-white shadow-xs">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Floating Notification Popover */}
      {open && (
        <div className="absolute -right-22 top-full mt-2 w-[min(20rem,calc(100vw-2rem))] sm:right-0 sm:w-96 origin-top-right rounded-2xl border border-slate-200/90 bg-white text-slate-900 shadow-2xl ring-1 ring-black/5 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900">Notifications</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-bold text-primary-800">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="flex items-center gap-1 text-xs font-semibold text-primary-700 hover:text-primary-800"
              >
                <CheckCheck className="size-3.5" />
                Mark all read
              </button>
            )}
          </div>

          {/* Notification Items List */}
          <div className="max-h-88 overflow-y-auto divide-y divide-slate-100 scrollbar-thin">
            {!loading && notifications.length === 0 && (
              <div className="px-4 py-10 text-center">
                <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <Bell className="size-5" />
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-700">All caught up!</p>
                <p className="text-xs text-slate-400">No new notifications at this time.</p>
              </div>
            )}

            {notifications.slice(0, 8).map((n) => (
              <button
                key={n._id}
                type="button"
                onClick={() => handleMarkRead(n._id)}
                className={cn(
                  "block w-full px-4 py-3 text-left transition-colors hover:bg-slate-50/90",
                  !n.is_read ? "bg-primary-50/30" : "bg-white"
                )}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={cn(
                      "mt-1.5 size-2 shrink-0 rounded-full",
                      !n.is_read ? "bg-primary-600" : "bg-transparent"
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "text-xs sm:text-sm text-slate-800",
                        !n.is_read ? "font-bold text-slate-900" : "font-medium"
                      )}
                    >
                      {n.title}
                    </p>
                    {n.message && (
                      <p className="mt-0.5 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {n.message}
                      </p>
                    )}
                    <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-slate-400">
                      <Clock className="size-3" />
                      {timeAgo(n.createdAt)}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Footer */}
          <div className="border-t border-slate-100 bg-slate-50/50 p-2 text-center">
            <Link
              to={`${basePath}/notifications`}
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-primary-700 transition-colors hover:bg-primary-50 hover:text-primary-800"
            >
              <span>View full notification history</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

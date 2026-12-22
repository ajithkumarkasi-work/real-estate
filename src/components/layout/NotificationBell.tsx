import { formatDistanceToNow } from "date-fns";
import { Bell, CheckCheck } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";

export default function NotificationBell() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const { notifications, markAsRead, markAllAsRead } = useNotificationStore();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  const myNotifications = useMemo(() => {
    if (!user) return [];
    return notifications.filter((n) => {
      if (n.actorId && n.actorId === user.id) return false;
      if (n.targetRole && n.targetRole === user.role) return true;
      if (n.targetUserId && n.targetUserId === user.id) return true;
      if (
        n.targetEmail &&
        n.targetEmail.toLowerCase() === user.email.toLowerCase()
      ) {
        return true;
      }
      return false;
    });
  }, [notifications, user]);

  const viewerKey = user?.id ?? "guest";
  const unreadCount = useMemo(
    () => myNotifications.filter((n) => !n.readBy.includes(viewerKey)).length,
    [myNotifications, viewerKey],
  );

  // Show live toast when a new notification arrives for this user
  useEffect(() => {
    if (!user) return;
    if (!initializedRef.current) {
      myNotifications.forEach((n) => seenIdsRef.current.add(n.id));
      initializedRef.current = true;
      return;
    }
    myNotifications.forEach((n) => {
      if (!seenIdsRef.current.has(n.id)) {
        seenIdsRef.current.add(n.id);
        if (!n.readBy.includes(viewerKey)) {
          toast.info(`${n.title}: ${n.message}`);
        }
      }
    });
  }, [myNotifications, user, viewerKey]);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  if (!user) return null;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications"
        className="relative rounded-full border border-black/10 p-2 text-slate-600 transition hover:border-brand hover:text-brand dark:border-white/15 dark:text-slate-300"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-12 z-[1400] w-80 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:w-96">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <span className="text-sm font-bold">Notifications</span>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={() =>
                  markAllAsRead(
                    viewerKey,
                    myNotifications.map((n) => n.id),
                  )
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            ) : null}
          </div>
          <div className="max-h-80 divide-y overflow-y-auto">
            {myNotifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No notifications yet.
              </div>
            ) : (
              myNotifications.map((item) => {
                const isUnread = !item.readBy.includes(viewerKey);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      markAsRead(item.id, viewerKey);
                      setOpen(false);
                      if (item.link) navigate(item.link);
                    }}
                    className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                      isUnread ? "bg-brand/5 dark:bg-brand/10" : ""
                    }`}
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        isUnread ? "bg-brand" : "bg-transparent"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        {item.message}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        {formatDistanceToNow(new Date(item.createdAt), {
                          addSuffix: true,
                        })}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

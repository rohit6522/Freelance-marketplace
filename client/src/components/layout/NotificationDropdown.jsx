import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import Icon from "../ui/Icon";
import { notificationService } from "../../services/notificationService";
import { useSocketEvent } from "../../hooks/useSocketEvent";
import { useClickOutside } from "../../hooks/useClickOutside";
import { useAnimatedPresence } from "../../hooks/useAnimatedPresence";
import { shortDate } from "../../utils/format";

function timeAgo(date) {
  if (!date) return "";
  const sec = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (sec < 60) return "Just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  if (days < 7) return `${days}d ago`;
  return shortDate(date);
}

const TYPE_CONFIG = {
  order_created: { icon: "shopping_bag", color: "text-primary bg-primary/10" },
  order_accepted: { icon: "task_alt", color: "text-emerald-500 bg-emerald-500/10" },
  order_delivered: { icon: "upload", color: "text-blue-500 bg-blue-500/10" },
  order_revision: { icon: "assignment_return", color: "text-amber-500 bg-amber-500/10" },
  order_completed: { icon: "payments", color: "text-primary bg-primary/10" },
  order_cancelled: { icon: "cancel", color: "text-red-500 bg-red-500/10" },
  order_disputed: { icon: "gavel", color: "text-amber-500 bg-amber-500/10" },
  custom_offer: { icon: "local_offer", color: "text-indigo-500 bg-indigo-500/10" },
  system: { icon: "notifications", color: "text-secondary bg-surface-container" },
};

export default function NotificationDropdown() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [ringing, setRinging] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  const { mounted, closing, ref: panelRef } = useAnimatedPresence(open);

  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close);

  const fetchNotifications = useCallback(async () => {
    try {
      const data = await notificationService.list();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Quiet fail if session isn't ready
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Real-time socket event for incoming notification
  useSocketEvent("notification:new", (newNotif) => {
    setNotifications((prev) => [newNotif, ...prev]);
    setUnreadCount((c) => c + 1);
    setRinging(true);
    setTimeout(() => setRinging(false), 650);
    toast((t) => (
      <div
        onClick={() => {
          toast.dismiss(t.id);
          if (newNotif.link) navigate(newNotif.link);
        }}
        className="cursor-pointer font-body-sm text-body-sm"
      >
        <strong className="block text-primary font-bold">{newNotif.title}</strong>
        <span>{newNotif.message}</span>
      </div>
    ), { icon: "🔔", duration: 4000 });
  });

  const toggleOpen = () => {
    if (!open) {
      setLoading(true);
      fetchNotifications().finally(() => setLoading(false));
    }
    setOpen((o) => !o);
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success("All notifications marked as read");
    } catch (err) {
      toast.error(err.message || "Failed to mark all as read");
    }
  };

  const handleItemClick = async (notif) => {
    if (!notif.isRead) {
      notificationService.markAsRead(notif._id).catch(() => {});
      setNotifications((prev) =>
        prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    setOpen(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={toggleOpen}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={unreadCount ? `${unreadCount} unread notifications` : "Notifications"}
        className="relative p-1 text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer active:scale-95"
      >
        <Icon name="notifications" className={`text-body-lg transition-transform ${ringing ? "ui-bell-ring text-primary" : ""}`} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 bg-primary text-on-primary text-[10px] font-bold rounded-full flex items-center justify-center px-1 shadow-sm transition-transform">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {mounted && (
        <div
          ref={panelRef}
          data-closing={closing ? "true" : undefined}
          role="dialog"
          aria-label="Notifications"
          className="ui-dropdown absolute right-0 top-full mt-2 w-80 sm:w-96 bg-surface-container-lowest border border-on-surface shadow-[4px_4px_0px_#0b1c30] z-50 overflow-hidden"
        >
          {/* Header */}
          <div className="p-space-sm sm:p-space-md border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
            <div className="flex items-center gap-space-xs">
              <span className="font-label-md text-label-md uppercase font-bold text-on-surface">Notifications</span>
              {unreadCount > 0 && (
                <span className="bg-primary/20 text-primary font-code-sm text-code-sm font-bold px-1.5 py-0.2 rounded">
                  {unreadCount} NEW
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="font-label-sm text-label-sm text-primary hover:underline font-bold uppercase cursor-pointer"
              >
                Mark all as read
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-96 overflow-y-auto divide-y divide-outline-variant">
            {loading && notifications.length === 0 ? (
              <div className="p-space-lg text-center font-body-sm text-on-surface-variant">
                Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-space-xl text-center">
                <Icon name="notifications_paused" className="text-4xl text-outline mb-1 mx-auto" />
                <p className="font-label-md text-label-md uppercase font-bold text-on-surface">All caught up!</p>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                  No notifications to display right now.
                </p>
              </div>
            ) : (
              notifications.map((n, idx) => {
                const conf = TYPE_CONFIG[n.type] || TYPE_CONFIG.system;
                return (
                  <div
                    key={n._id}
                    onClick={() => handleItemClick(n)}
                    style={{ animationDelay: `${Math.min(idx * 30, 180)}ms` }}
                    className={`ui-stagger-item p-space-sm sm:p-space-md flex items-start gap-space-sm hover:bg-surface-container-low transition-colors cursor-pointer relative ${
                      !n.isRead ? "bg-primary/5" : ""
                    }`}
                  >
                    <div className={`w-8 h-8 rounded shrink-0 flex items-center justify-center ${conf.color}`}>
                      <Icon name={conf.icon} className="text-[18px]" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className={`font-label-sm text-label-sm uppercase font-bold truncate ${!n.isRead ? "text-primary" : "text-on-surface"}`}>
                          {n.title}
                        </span>
                        <span className="font-code-sm text-[11px] text-on-surface-variant shrink-0">
                          {timeAgo(n.createdAt)}
                        </span>
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-2 leading-snug">
                        {n.message}
                      </p>
                    </div>

                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1.5" title="Unread" />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

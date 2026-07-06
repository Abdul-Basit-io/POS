import { useState } from "react";
import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { useNotifications, useUnreadCount, useMarkAsRead, useMarkAllAsRead } from "../../hooks/useNotifications";
import { NotificationItem } from "./NotificationItem";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { data: unreadCount = 0 } = useUnreadCount();
  const { data, isLoading } = useNotifications({ page: 1, limit: 5 });
  const markAsRead = useMarkAsRead();
  const markAllAsRead = useMarkAllAsRead();

  const handleItemClick = (notification) => {
    if (!notification.isRead) markAsRead.mutate(notification._id);
    // Route to the underlying sale/product/store using notification.metadata
    // once your sale/product detail routes are finalized — left as-is for now.
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -right-1 -top-1 h-5 min-w-5 justify-center rounded-full px-1 text-[10px]"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-sm font-medium">Notifications</span>
          {unreadCount > 0 && (
            <button onClick={() => markAllAsRead.mutate()} className="text-xs text-muted-foreground hover:text-foreground">
              Mark all as read
            </button>
          )}
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {isLoading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Loading…</p>
          ) : data?.notifications?.length ? (
            <div className="space-y-1">
              {data.notifications.map((n) => (
                <NotificationItem key={n._id} notification={n} onClick={handleItemClick} />
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">No notifications yet.</p>
          )}
        </div>

        <Link to="/notifications" onClick={() => setOpen(false)} className="block border-t px-3 py-2 text-center text-sm text-primary hover:bg-muted">
          View all
        </Link>
      </PopoverContent>
    </Popover>
  );
}
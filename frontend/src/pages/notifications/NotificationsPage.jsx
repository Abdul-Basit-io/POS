import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  useNotifications,
  useMarkAsRead,
  useMarkAllAsRead,
  useDeleteNotification,
} from "../../hooks/useNotifications";
import { NotificationItem } from "../../components/notifications/NotificationItem";

export default function NotificationsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const limit = 15;

  const { data, isLoading, isFetching } = useNotifications({ page, limit, search });
  const markAsRead = useMarkAsRead();
  const markAllAsRead = useMarkAllAsRead();
  const deleteNotification = useDeleteNotification();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
        <p className="text-sm text-muted-foreground">All your recent activity in one place</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          placeholder="Search notifications..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="sm:max-w-xs"
        />
        <Button variant="outline" onClick={() => markAllAsRead.mutate()}>
          Mark all as read
        </Button>
      </div>

      <div className={`space-y-1 transition-opacity ${isFetching ? "opacity-60" : "opacity-100"}`}>
        {isLoading ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>
        ) : data?.notifications?.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">No notifications found.</p>
        ) : (
          data?.notifications.map((n) => (
            <div key={n._id} className="flex items-center gap-2">
              <div className="flex-1">
                <NotificationItem
                  notification={n}
                  onClick={(notif) => !notif.isRead && markAsRead.mutate(notif._id)}
                />
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => deleteNotification.mutate(n._id)}
                className="shrink-0 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))
        )}
      </div>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {data.currentPage} of {data.totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
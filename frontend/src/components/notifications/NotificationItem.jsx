import { cn } from "../../lib/utils";
import { formatDateTime } from "../../lib/formatters";
import { NOTIFICATION_TYPE_CONFIG } from "../../config/notificationTypes";

export function NotificationItem({ notification, onClick }) {
  const config = NOTIFICATION_TYPE_CONFIG[notification.type] || NOTIFICATION_TYPE_CONFIG.SYSTEM;
  const Icon = config.icon;

  return (
    <button
      onClick={() => onClick(notification)}
      className={cn(
        "flex w-full items-start gap-3 rounded-md px-3 py-2 text-left transition-colors hover:bg-muted",
        !notification.isRead && "bg-muted/50"
      )}
    >
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", config.color)} />
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm", !notification.isRead && "font-medium")}>{notification.title}</p>
        <p className="truncate text-xs text-muted-foreground">{notification.message}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{formatDateTime(notification.createdAt)}</p>
      </div>
      {!notification.isRead && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
    </button>
  );
}
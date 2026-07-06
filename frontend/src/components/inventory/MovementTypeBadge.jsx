import { MOVEMENT_TYPE_CONFIG } from "../../config/inventoryMovementTypes";
import { cn } from "@/lib/utils";

export function MovementTypeBadge({ type }) {
  const config = MOVEMENT_TYPE_CONFIG[type];
  if (!config) return <span className="text-sm text-muted-foreground">{type}</span>;

  const Icon = config.icon;

  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm font-medium", config.color)}>
      <Icon className="h-4 w-4" />
      {config.label}
    </span>
  );
}
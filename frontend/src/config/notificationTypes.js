import { ShoppingCart, AlertTriangle, PackageX, Store, Bell } from "lucide-react";

// Mirrors NOTIFICATION_TYPES from notification.model.js exactly.
export const NOTIFICATION_TYPE_CONFIG = {
  SALE: { icon: ShoppingCart, color: "text-emerald-500" },
  LOW_STOCK: { icon: AlertTriangle, color: "text-amber-500" },
  OUT_OF_STOCK: { icon: PackageX, color: "text-destructive" },
  STORE: { icon: Store, color: "text-blue-500" },
  SYSTEM: { icon: Bell, color: "text-muted-foreground" },
};
import { ArrowUpCircle, ArrowDownCircle, RotateCcw, AlertTriangle, Settings2, PackagePlus } from "lucide-react";

// Mirrors MOVEMENT_TYPES from inventoryMovement.model.js exactly.
export const MOVEMENT_TYPE_CONFIG = {
  purchase: { label: "Purchase", icon: ArrowUpCircle, color: "text-emerald-600", sign: "+" },
  return: { label: "Return", icon: RotateCcw, color: "text-emerald-600", sign: "+" },
  sale: { label: "Sale", icon: ArrowDownCircle, color: "text-red-600", sign: "-" },
  damage: { label: "Damage", icon: AlertTriangle, color: "text-red-600", sign: "-" },
  adjustment: { label: "Adjustment", icon: Settings2, color: "text-blue-600", sign: "±" },
  opening_stock: { label: "Opening Stock", icon: PackagePlus, color: "text-blue-600", sign: "+" },
};

export const MOVEMENT_TYPE_OPTIONS = Object.entries(MOVEMENT_TYPE_CONFIG).map(([value, cfg]) => ({
  value,
  label: cfg.label,
}));
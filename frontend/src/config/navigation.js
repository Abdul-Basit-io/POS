import { LayoutDashboard, Store, Boxes, Package, Archive, Users, Receipt, Settings, Monitor, FileBarChart } from "lucide-react";

export const navigationConfig = [

  { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard, roles: ["admin", "store_owner"] },
  //admin only 
  { label: "Stores", to: "/stores", icon: Store, roles: ["admin"] },
  { label: "Categories", to: "/categories", icon: Boxes, roles: ["admin", "store_owner"] },
  { label: "Products", to: "/products", icon: Package, roles: ["admin", "store_owner"] },
  { label: "Inventory", to: "/inventory", icon: Archive, roles: ["admin", "store_owner"] },
  { label: "Customers", to: "/customers", icon: Users, roles: ["admin", "store_owner"] },
  { label: "Sales", to: "/sales", icon: Receipt, roles: ["admin", "store_owner"] },
  { label: "Reports", to: "/reports", icon: FileBarChart, roles: ["admin", "store_owner"] },
  { label: "Settings", to: "/settings", icon: Settings, roles: ["admin", "store_owner"] },
  { label: "Sessions", to: "/sessions", icon: Monitor, roles: ["admin", "store_owner"] },


];
export function getNavForRole(role) {
  return navigationConfig.filter((item) => item.roles.includes(role));
}
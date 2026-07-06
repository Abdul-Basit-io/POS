import { NavLink } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useSidebar } from "../hooks/useSidebar";
import { getNavForRole } from "../config/navigation";
import { cn } from "@/lib/utils";
import { Store, ChevronLeft } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";

// Shared between desktop (collapsible) and mobile (always expanded, inside the Sheet)
export function SidebarContent({ onNavigate, isCollapsed = false }) {
  const { user } = useAuth();
  const navItems = getNavForRole(user?.role);

  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-16 items-center gap-2 border-b", isCollapsed ? "justify-center px-2" : "px-6")}>
        <Store className="h-6 w-6 shrink-0" />
        {!isCollapsed && <span className="text-lg font-semibold">POS System</span>}
      </div>

      <TooltipProvider delayDuration={0}>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const link = (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    isCollapsed && "justify-center px-2",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )
                }
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {!isCollapsed && item.label}
              </NavLink>
            );

            if (!isCollapsed) return link;

            return (
              <Tooltip key={item.to}>
                <TooltipTrigger asChild>{link}</TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            );
          })}
        </nav>
      </TooltipProvider>
    </div>
  );
}

// Desktop: fixed sidebar, collapsible between full width and icon rail
export function Sidebar() {
  const { isCollapsed, toggleCollapse } = useSidebar();

  return (
    <aside
      className={cn(
        "relative hidden shrink-0 border-r bg-background transition-all duration-200 lg:block",
        isCollapsed ? "w-16" : "w-64"
      )}
    >
      <SidebarContent isCollapsed={isCollapsed} />

      <button
        onClick={toggleCollapse}
        aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="absolute -right-3 top-16 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border bg-background shadow-sm hover:bg-muted"
      >
        <ChevronLeft className={cn("h-3.5 w-3.5 transition-transform", isCollapsed && "rotate-180")} />
      </button>
    </aside>
  );
}
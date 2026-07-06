import { Button } from "@/components/ui/button";
import { MobileSidebar } from "./MobileSidebar";
import { Breadcrumbs } from "./Breadcrumbs";
import { ThemeToggle } from "./ThemeToggle";
import { ProfileDropdown } from "./ProfileDropdown";
import { NotificationBell } from "./notifications/NotificationBell";

export function Topbar() {
  return (
    <header className="flex h-16 items-center justify-between gap-4 border-b bg-background px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <MobileSidebar />
        <Breadcrumbs />
      </div>

      <div className="flex items-center gap-2">
        <NotificationBell />
        <ThemeToggle />
        <ProfileDropdown />
      </div>
    </header>
  );
}
/**
 * DashboardLayout - Main layout wrapper for all dashboard pages.
 * 
 * Combines:
 * - Sidebar (desktop: fixed, mobile: drawer via Sheet)
 * - Topbar (with hamburger menu, user menu, theme toggle)
 * - Content area (children render here)
 * 
 * Responsive behavior:
 * - Mobile (<1024px): Sidebar hidden by default, opens as Sheet drawer
 * - Desktop (≥1024px): Sidebar always visible, collapsible
 * 
 * Usage:
 * <DashboardLayout pageTitle="Products">
 *   <ProductsPage />
 * </DashboardLayout>
 */

import { useState } from 'react'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { Sheet, SheetContent } from '@/components/ui/sheet'

export const DashboardLayout = ({ children, pageTitle = 'Dashboard' }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false)
  }

  const openMobileMenu = () => {
    setIsMobileMenuOpen(true)
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop Sidebar - hidden on mobile */}
      <aside className="hidden lg:block">
        <Sidebar />
      </aside>

      {/* Mobile Sidebar - Sheet drawer */}
      <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
        <SheetContent side="left" className="p-0 w-64">
          <Sidebar isMobile onNavigate={closeMobileMenu} />
        </SheetContent>
      </Sheet>

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Topbar */}
        <Topbar pageTitle={pageTitle} onMenuClick={openMobileMenu} />

        {/* Page Content - scrollable */}
        <main className="flex-1 overflow-y-auto bg-muted/30">
          <div className="container mx-auto p-4 sm:p-6 lg:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}

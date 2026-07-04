/**
 * Sidebar - Main navigation sidebar.
 * 
 * Features:
 * - Collapsible (full ↔ icon-only)
 * - State persisted to localStorage
 * - Mobile: renders inside Sheet (off-canvas drawer)
 * - Desktop: fixed sidebar with collapse toggle
 * - Shows only nav items allowed for current user's role
 * - Disabled items are greyed out (features not yet built)
 * 
 * Responsive behavior:
 * - Mobile (<1024px): Hidden by default, opens via hamburger in Topbar
 * - Desktop (≥1024px): Always visible, collapsible via chevron button
 */

import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { getNavigationForRole } from '@/config/navigation'
import useAuthStore from '@/stores/authStore'

export const Sidebar = ({ isMobile = false, onNavigate }) => {
  const location = useLocation()
  const { user } = useAuthStore()
  
  // Load collapse state from localStorage (desktop only)
  const [isCollapsed, setIsCollapsed] = useState(() => {
    if (isMobile) return false
    const stored = localStorage.getItem('sidebar-collapsed')
    return stored === 'true'
  })

  // Persist collapse state to localStorage
  useEffect(() => {
    if (!isMobile) {
      localStorage.setItem('sidebar-collapsed', isCollapsed.toString())
    }
  }, [isCollapsed, isMobile])

  // Get navigation items for current user's role
  const navItems = user ? getNavigationForRole(user.role) : []

  const handleNavClick = () => {
    if (isMobile && onNavigate) {
      onNavigate() // Close mobile drawer after navigation
    }
  }

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed)
  }

  return (
    <div
      className={cn(
        'flex flex-col h-full bg-card border-r border-border',
        isMobile ? 'w-64' : isCollapsed ? 'w-16' : 'w-64',
        'transition-all duration-300 ease-in-out'
      )}
    >
      {/* Logo / Brand */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className={cn('flex items-center gap-2', isCollapsed && !isMobile && 'justify-center')}>
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
            <span className="text-primary-foreground font-bold text-sm">POS</span>
          </div>
          {(!isCollapsed || isMobile) && (
            <span className="font-semibold text-foreground">POS System</span>
          )}
        </div>

        {/* Collapse toggle (desktop only) */}
        {!isMobile && (
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleCollapse}
            className={cn('h-8 w-8 flex-shrink-0', isCollapsed && 'mx-auto')}
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        )}
      </div>

      {/* Navigation Items */}
      <nav className="flex-1 overflow-y-auto p-2">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path
            const Icon = item.icon
            const isDisabled = item.disabled

            return (
              <li key={item.id}>
                {isDisabled ? (
                  // Disabled item (not clickable)
                  <div
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 rounded-md',
                      'text-muted-foreground cursor-not-allowed opacity-50',
                      isCollapsed && !isMobile && 'justify-center'
                    )}
                    title={isCollapsed && !isMobile ? item.label : undefined}
                  >
                    <Icon className="h-5 w-5 flex-shrink-0" />
                    {(!isCollapsed || isMobile) && (
                      <span className="text-sm">{item.label}</span>
                    )}
                  </div>
                ) : (
                  // Active nav item
                  <Link
                    to={item.path}
                    onClick={handleNavClick}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 rounded-md transition-colors',
                      'hover:bg-accent hover:text-accent-foreground',
                      isActive && 'bg-primary text-primary-foreground hover:bg-primary/90',
                      !isActive && 'text-muted-foreground',
                      isCollapsed && !isMobile && 'justify-center'
                    )}
                    title={isCollapsed && !isMobile ? item.label : undefined}
                  >
                    <Icon className="h-5 w-5 flex-shrink-0" />
                    {(!isCollapsed || isMobile) && (
                      <span className="text-sm font-medium">{item.label}</span>
                    )}
                    {item.badge && (!isCollapsed || isMobile) && (
                      <span className="ml-auto bg-destructive text-destructive-foreground text-xs px-2 py-0.5 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                )}
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Footer - User info (collapsed shows just initials) */}
      {user && (
        <div className="p-4 border-t border-border">
          <div
            className={cn(
              'flex items-center gap-3',
              isCollapsed && !isMobile && 'justify-center'
            )}
          >
            <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-semibold">
                {user.name?.charAt(0).toUpperCase() || 'U'}
              </span>
            </div>
            {(!isCollapsed || isMobile) && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user.name}</p>
                <p className="text-xs text-muted-foreground truncate">{user.role}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

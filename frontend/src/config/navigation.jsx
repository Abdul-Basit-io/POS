/**
 * Navigation configuration - role-based menu items.
 * 
 * Each nav item can specify:
 * - icon: Lucide icon component
 * - label: Display text
 * - path: Route path
 * - roles: Array of roles that can see this item (['admin', 'store_owner'])
 * - badge: Optional badge count (for notifications, etc.)
 * - disabled: Set to true for features not yet implemented
 * 
 * The Sidebar component filters this array based on current user's role.
 */

import {
  LayoutDashboard,
  Store,
  Package,
  ShoppingCart,
  Users,
  BarChart3,
  Settings,
  Bell,
  FolderTree,
  Warehouse,
} from 'lucide-react'

export const navigationConfig = [
  {
    id: 'dashboard',
    icon: LayoutDashboard,
    label: 'Dashboard',
    path: '/admin/dashboard',
    roles: ['admin'],
  },
  {
    id: 'store-dashboard',
    icon: LayoutDashboard,
    label: 'Dashboard',
    path: '/store/dashboard',
    roles: ['store_owner'],
  },
  {
    id: 'stores',
    icon: Store,
    label: 'Stores',
    path: '/admin/stores',
    roles: ['admin'],
    disabled: false, // NOW IMPLEMENTED
  },
  {
    id: 'categories',
    icon: FolderTree,
    label: 'Categories',
    path: '/store/categories',
    roles: ['store_owner'],
    disabled: false, // NOW IMPLEMENTED
  },
  {
    id: 'products',
    icon: Package,
    label: 'Products',
    path: '/store/products',
    roles: ['store_owner'],
    disabled: false, // NOW IMPLEMENTED
  },
  {
    id: 'inventory',
    icon: Warehouse,
    label: 'Inventory',
    path: '/store/inventory',
    roles: ['store_owner'],
    disabled: true, // Not yet implemented
  },
  {
    id: 'sales',
    icon: ShoppingCart,
    label: 'Sales',
    path: '/store/sales',
    roles: ['store_owner'],
    disabled: true, // Not yet implemented
  },
  {
    id: 'customers',
    icon: Users,
    label: 'Customers',
    path: '/store/customers',
    roles: ['store_owner'],
    disabled: true, // Not yet implemented
  },
  {
    id: 'reports',
    icon: BarChart3,
    label: 'Reports',
    path: '/store/reports',
    roles: ['admin', 'store_owner'],
    disabled: true, // Not yet implemented
  },
  {
    id: 'notifications',
    icon: Bell,
    label: 'Notifications',
    path: '/notifications',
    roles: ['admin', 'store_owner'],
    disabled: true, // Not yet implemented
  },
  {
    id: 'settings',
    icon: Settings,
    label: 'Settings',
    path: '/settings',
    roles: ['admin', 'store_owner'],
    disabled: true, // Not yet implemented
  },
]

/**
 * Get navigation items filtered by user role
 */
export const getNavigationForRole = (userRole) => {
  return navigationConfig.filter((item) => item.roles.includes(userRole))
}

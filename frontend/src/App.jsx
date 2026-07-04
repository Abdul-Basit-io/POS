/**
 * App.jsx - Root application component.
 * 
 * Sets up:
 * - React Router with auth routes
 * - TanStack Query provider
 * - Toast notifications
 * - Theme provider (light/dark mode)
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { ThemeProvider } from '@/components/theme-provider'
import { Login } from '@/pages/auth/Login'
import { SetPassword } from '@/pages/auth/SetPassword'
import { AdminDashboard } from '@/pages/dashboard/AdminDashboard'
import { StoreDashboard } from '@/pages/dashboard/StoreDashboard'
import { Stores } from '@/pages/stores/Stores'
import { StoreDetail } from '@/pages/stores/StoreDetail'
import { Categories } from '@/pages/categories/Categories'
import { Products } from '@/pages/products/Products'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'

// Create QueryClient instance
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="system" storageKey="pos-ui-theme">
        <BrowserRouter>
          <Routes>
            {/* Redirect root to login for now */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            
            {/* Auth routes (public) */}
            <Route path="/login" element={<Login />} />
            <Route path="/set-password" element={<SetPassword />} />
            
            {/* Protected admin routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/stores"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <Stores />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/stores/:id"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <StoreDetail />
                </ProtectedRoute>
              }
            />
            
            {/* Protected store owner routes */}
            <Route
              path="/store/dashboard"
              element={
                <ProtectedRoute allowedRoles={['store_owner']}>
                  <StoreDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/store/categories"
              element={
                <ProtectedRoute allowedRoles={['store_owner']}>
                  <Categories />
                </ProtectedRoute>
              }
            />
            <Route
              path="/store/products"
              element={
                <ProtectedRoute allowedRoles={['store_owner']}>
                  <Products />
                </ProtectedRoute>
              }
            />
            
            {/* Catch-all - redirect to login */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>

        {/* Toast notifications */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: 'hsl(var(--background))',
              color: 'hsl(var(--foreground))',
              border: '1px solid hsl(var(--border))',
            },
            success: {
              iconTheme: {
                primary: 'hsl(var(--primary))',
                secondary: 'hsl(var(--primary-foreground))',
              },
            },
            error: {
              iconTheme: {
                primary: 'hsl(var(--destructive))',
                secondary: 'hsl(var(--destructive-foreground))',
              },
            },
          }}
        />
      </ThemeProvider>
    </QueryClientProvider>
  )
}

export default App

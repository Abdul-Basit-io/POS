/**
 * ProtectedRoute - Authentication guard for protected pages.
 * 
 * Critical functionality:
 * 1. On mount, if no access token in memory, silently calls /refresh to restore session
 * 2. Shows full-page loading state while checking auth (no flash of login/content)
 * 3. Redirects unauthenticated users to /login
 * 4. Enforces role-based access (admin routes vs store_owner routes)
 * 5. Redirects users to their proper dashboard if they access wrong role's routes
 * 
 * Why this matters:
 * - Access tokens are in-memory only (wiped on hard refresh)
 * - httpOnly refresh cookie survives refresh
 * - Must silently restore session before deciding auth state
 * 
 * Usage:
 * <ProtectedRoute allowedRoles={['admin']}>
 *   <AdminDashboard />
 * </ProtectedRoute>
 */

import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import useAuthStore from '@/stores/authStore'
import { authApi } from '@/lib/authApi'
import { Spinner } from '@/components/ui/spinner'

export const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const location = useLocation()
  const { accessToken, user, setAccessToken, setUser, logout } = useAuthStore()
  const [isChecking, setIsChecking] = useState(true)

  useEffect(() => {
    const checkAuth = async () => {
      // If already have access token, verify user data exists
      if (accessToken) {
        // If we have token but no user data, fetch it
        if (!user) {
          try {
            const response = await authApi.getMe()
            setUser(response.user)
          } catch (error) {
            console.error('Failed to fetch user data:', error)
            logout()
          }
        }
        setIsChecking(false)
        return
      }

      // No access token - try to restore session via /refresh
      try {
        const response = await authApi.refresh()
        setAccessToken(response.accessToken)

        // Fetch user data after restoring token
        const userResponse = await authApi.getMe()
        setUser(userResponse.user)
      } catch (error) {
        // Refresh failed - no valid session (normal on first visit or expired session)
        console.log('No valid session to restore')
        logout()
      } finally {
        setIsChecking(false)
      }
    }

    checkAuth()
  }, [accessToken, user, setAccessToken, setUser, logout])

  // Show loading state while checking auth - prevents flash of login/content
  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <Spinner className="h-8 w-8 mx-auto" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  // Not authenticated - redirect to login
  if (!accessToken || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Check role-based access
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    // User is authenticated but accessing wrong role's route
    // Redirect to their proper dashboard
    const redirectPath = user.role === 'admin' ? '/admin/dashboard' : '/store/dashboard'
    return <Navigate to={redirectPath} replace />
  }

  // All checks passed - render protected content
  return children
}

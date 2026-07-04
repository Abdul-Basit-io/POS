/**
 * useAuthCheck hook - handles initial authentication check on app load.
 * 
 * On mount, if no access token exists in memory (e.g., after page refresh),
 * attempts to restore session by calling /refresh (reads httpOnly cookie).
 * 
 * This is critical because:
 * - Access tokens are NOT persisted to localStorage (security)
 * - On page refresh, memory is wiped but httpOnly cookie still valid
 * - Must silently restore session before rendering protected routes
 * 
 * Returns:
 * - isChecking: true while /refresh is in progress
 * - isAuthenticated: true if session restored or already authenticated
 * 
 * Usage:
 * - ProtectedRoute wrapper uses this to show loading state during check
 * - App root can use this to delay rendering until auth state known
 */

import { useEffect, useState } from 'react'
import useAuthStore from '@/stores/authStore'
import { authApi } from '@/lib/authApi'

export const useAuthCheck = () => {
  const [isChecking, setIsChecking] = useState(true)
  const { accessToken, setAccessToken, logout } = useAuthStore()

  useEffect(() => {
    const checkAuth = async () => {
      // If already have access token, no need to refresh
      if (accessToken) {
        setIsChecking(false)
        return
      }

      // Try to restore session via /refresh
      try {
        const data = await authApi.refresh()
        
        // Store new access token
        setAccessToken(data.accessToken)
        
        // Optionally fetch user data via /me
        // (or trust that /refresh includes user in response if backend changes)
        // For now, we'll fetch user on first protected route load
      } catch (error) {
        // Refresh failed - no valid session
        // This is normal on first visit or after session expires
        console.log('No valid session to restore')
        logout()
      } finally {
        setIsChecking(false)
      }
    }

    checkAuth()
  }, []) // Run once on mount

  return {
    isChecking,
    isAuthenticated: !!accessToken,
  }
}

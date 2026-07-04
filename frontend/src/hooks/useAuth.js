/**
 * useAuth hook - provides auth operations and state.
 * 
 * Combines Zustand store state with auth API calls.
 * Used throughout the app for login, logout, and auth checks.
 * 
 * Usage:
 * const { user, isAuthenticated, login, logout, isLoading } = useAuth()
 */

import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import useAuthStore from '@/stores/authStore'
import { authApi } from '@/lib/authApi'

export const useAuth = () => {
  const navigate = useNavigate()
  const { accessToken, user, isAuthenticated, login: setAuthState, logout: clearAuthState } = useAuthStore()

  /**
   * Login mutation
   */
  const loginMutation = useMutation({
    mutationFn: ({ email, password }) => authApi.login(email, password),
    onSuccess: (data) => {
      // Store auth state
      setAuthState(data.user.accessToken, data.user)

      // Redirect based on role
      const redirectPath = data.user.role === 'admin' 
        ? '/admin/dashboard' 
        : '/store/dashboard'
      
      navigate(redirectPath, { replace: true })
      
      toast.success(`Welcome back, ${data.user.name}!`)
    },
    onError: (error) => {
      // Error handling done in the component - just log here
      console.error('Login error:', error)
    },
  })

  /**
   * Logout mutation
   */
  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      // Clear auth state
      clearAuthState()
      
      // Redirect to login
      navigate('/login', { replace: true })
      
      toast.success('Logged out successfully')
    },
    onError: (error) => {
      console.error('Logout error:', error)
      
      // Even if API call fails, clear local state and redirect
      clearAuthState()
      navigate('/login', { replace: true })
      
      toast.error('Logged out (with errors)')
    },
  })

  /**
   * Set password mutation (for invite flow)
   */
  const setPasswordMutation = useMutation({
    mutationFn: ({ token, password }) => authApi.setPassword(token, password),
  })

  return {
    // State
    accessToken,
    user,
    isAuthenticated,

    // Mutations
    login: loginMutation.mutateAsync,
    logout: logoutMutation.mutateAsync,
    setPassword: setPasswordMutation.mutateAsync,

    // Loading states
    isLoggingIn: loginMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
    isSettingPassword: setPasswordMutation.isPending,
  }
}

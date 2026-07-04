/**
 * Zustand auth store - manages authentication state in memory only.
 * 
 * Deliberately NOT persisted to localStorage - on page refresh, the access token
 * is gone and must be re-derived via /refresh (httpOnly cookie still valid).
 * This is more secure than storing tokens in localStorage where XSS can steal them.
 * 
 * State:
 * - accessToken: JWT access token (15min expiry, in-memory only)
 * - user: { _id, name, email, role, store, status }
 * - isAuthenticated: computed - true if accessToken exists
 * 
 * Actions:
 * - login: sets accessToken + user after successful login
 * - logout: clears all auth state
 * - setAccessToken: updates only the access token (used by refresh logic)
 * - setUser: updates only the user object (used by /me endpoint)
 */

import { create } from 'zustand'

const useAuthStore = create((set, get) => ({
  // State
  accessToken: null,
  user: null,

  // Computed
  get isAuthenticated() {
    return !!get().accessToken
  },

  // Actions
  login: (accessToken, user) => {
    set({
      accessToken,
      user,
    })
  },

  logout: () => {
    set({
      accessToken: null,
      user: null,
    })
  },

  setAccessToken: (accessToken) => {
    set({ accessToken })
  },

  setUser: (user) => {
    set({ user })
  },
}))

export default useAuthStore

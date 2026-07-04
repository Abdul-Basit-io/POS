/**
 * Auth API functions - all authentication-related endpoint calls.
 * 
 * Endpoints:
 * - login: POST /auth/login → returns { user, accessToken }
 * - setPassword: POST /auth/set-password → consumes invite token
 * - refresh: POST /auth/refresh → returns new accessToken
 * - logout: POST /auth/logout → revokes session
 * - getMe: GET /auth/me → returns current user
 */

import api from './axios'

export const authApi = {
  /**
   * Login with email and password
   * @param {string} email
   * @param {string} password
   * @returns {Promise<{ user, accessToken }>}
   */
  login: async (email, password) => {
    const response = await api.post('/auth/login', { email, password })
    return response.data
  },

  /**
   * Set password using invite token
   * @param {string} token - invite token from URL
   * @param {string} password - new password
   * @returns {Promise<{ message }>}
   */
  setPassword: async (token, password) => {
    const response = await api.post('/auth/set-password', { token, password })
    return response.data
  },

  /**
   * Refresh access token (reads httpOnly cookie automatically)
   * @returns {Promise<{ accessToken }>}
   */
  refresh: async () => {
    const response = await api.post('/auth/refresh')
    return response.data
  },

  /**
   * Logout - revokes session and clears cookie
   * @returns {Promise<{ message }>}
   */
  logout: async () => {
    const response = await api.post('/auth/logout')
    return response.data
  },

  /**
   * Get current user info
   * @returns {Promise<{ user }>}
   */
  getMe: async () => {
    const response = await api.get('/auth/me')
    return response.data
  },
}

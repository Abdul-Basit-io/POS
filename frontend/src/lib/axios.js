/**
 * Axios instance with auth interceptors and refresh token queueing.
 * 
 * Features:
 * 1. Automatically attaches accessToken to every request (Authorization header)
 * 2. On 401 response, attempts /refresh once and retries original request
 * 3. Queues concurrent 401 requests to prevent multiple /refresh calls (critical!)
 * 4. On failed refresh, clears auth state and redirects to /login
 * 
 * Refresh token queueing is critical because:
 * - Backend rotates refresh token on every /refresh call
 * - Multiple concurrent /refresh calls would invalidate each other
 * - This queues all 401s behind a single /refresh attempt
 */

import axios from 'axios'
import useAuthStore from '@/stores/authStore'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // Required to send/receive httpOnly cookies
  headers: {
    'Content-Type': 'application/json',
  },
})

// Refresh token state - shared across all interceptors
let isRefreshing = false
let failedQueue = []

/**
 * Process queued requests after refresh succeeds/fails
 */
const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else {
      prom.resolve(token)
    }
  })

  failedQueue = []
}

/**
 * Request interceptor - attach access token to every request
 */
api.interceptors.request.use(
  (config) => {
    const { accessToken } = useAuthStore.getState()

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`
    }

    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

/**
 * Response interceptor - handle 401s with refresh token queueing
 */
api.interceptors.response.use(
  (response) => {
    // Pass through successful responses
    return response
  },
  async (error) => {
    const originalRequest = error.config

    // If error is not 401, reject immediately
    if (error.response?.status !== 401) {
      return Promise.reject(error)
    }

    // If this is a /refresh or /login request that failed, don't retry
    if (
      originalRequest.url?.includes('/auth/refresh') ||
      originalRequest.url?.includes('/auth/login')
    ) {
      return Promise.reject(error)
    }

    // If already retried, don't retry again (prevent infinite loop)
    if (originalRequest._retry) {
      return Promise.reject(error)
    }

    originalRequest._retry = true

    // If refresh is already in progress, queue this request
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject })
      })
        .then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`
          return api(originalRequest)
        })
        .catch((err) => {
          return Promise.reject(err)
        })
    }

    // Start refresh process
    isRefreshing = true

    try {
      // Call /refresh endpoint (reads httpOnly cookie automatically)
      const response = await axios.post(
        `${API_URL}/auth/refresh`,
        {},
        { withCredentials: true }
      )

      const { accessToken } = response.data

      // Update auth store with new token
      useAuthStore.getState().setAccessToken(accessToken)

      // Process queued requests with new token
      processQueue(null, accessToken)

      // Retry original request with new token
      originalRequest.headers.Authorization = `Bearer ${accessToken}`
      return api(originalRequest)
    } catch (refreshError) {
      // Refresh failed - clear auth state and redirect to login
      processQueue(refreshError, null)
      
      // Clear auth store
      useAuthStore.getState().logout()

      // Redirect to login (only if not already there)
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login'
      }

      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  }
)

export default api

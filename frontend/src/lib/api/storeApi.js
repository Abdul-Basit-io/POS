/**
 * Store API client - matches backend contract exactly.
 * 
 * Backend endpoints:
 * - POST /api/stores - Create store and owner account (admin only)
 * - GET /api/stores - List stores with pagination, search, filters (admin only)
 * - GET /api/stores/:id - Get single store details (admin only)
 * - PATCH /api/stores/:id/status - Update store status (admin only)
 * 
 * Role restrictions:
 * - ALL endpoints require admin role
 * - Enforced at backend route middleware level
 * 
 * All requests use the configured axios instance (withCredentials, interceptors).
 */

import api from '../axios'

export const storeApi = {
  /**
   * Create new store and store_owner account
   * 
   * Flow:
   * 1. Creates store
   * 2. Creates store_owner with status="invited"
   * 3. Generates set-password token
   * 4. Sends invitation email
   * 5. Returns inviteEmailSent flag
   * 
   * @param {Object} data - Store and owner data
   * @param {string} data.storeName - Store name (2-100 chars, required)
   * @param {string} data.ownerName - Owner name (2-100 chars, required)
   * @param {string} data.ownerEmail - Owner email (valid email, required, lowercased)
   * @param {string} [data.address] - Store address (optional)
   * @param {string} [data.phone] - Store phone (7-15 chars, optional)
   * 
   * @returns {Promise<{
   *   message: string,
   *   inviteEmailSent: boolean,
   *   store: {
   *     _id: string,
   *     name: string,
   *     address: string,
   *     phone: string,
   *     status: "active"
   *   },
   *   owner: {
   *     _id: string,
   *     name: string,
   *     email: string,
   *     status: "invited"
   *   }
   * }>}
   * 
   * @throws {AxiosError} 409 - Email already exists
   * @throws {AxiosError} 500 - Transaction failed or server error
   */
  createStore: async (data) => {
    const response = await api.post('/stores', data)
    return response.data
  },

  /**
   * Get paginated list of stores
   * 
   * @param {Object} params - Query parameters
   * @param {string} [params.search] - Search by store name (case-insensitive regex)
   * @param {string} [params.status] - Filter by status: 'active' | 'inactive'
   * @param {string} [params.page='1'] - Page number (minimum 1)
   * @param {string} [params.limit='10'] - Items per page (minimum 1)
   * @param {string} [params.sortBy='createdAt'] - Sort field
   * @param {string} [params.sortOrder='desc'] - Sort direction: 'asc' | 'desc'
   * 
   * @returns {Promise<{
   *   message: string,
   *   stores: Array<{
   *     _id: string,
   *     name: string,
   *     owner: {
   *       _id: string,
   *       name: string,
   *       email: string,
   *       status: "invited" | "active" | "disabled",
   *       lastLoginAt: string | null
   *     },
   *     address: string,
   *     phone: string,
   *     status: "active" | "inactive",
   *     createdAt: string,
   *     updatedAt: string
   *   }>,
   *   totalStores: number,
   *   currentPage: number,
   *   totalPages: number
   * }>}
   */
  getStores: async (params = {}) => {
    const response = await api.get('/stores', { params })
    return response.data
  },

  /**
   * Get single store by ID
   * 
   * @param {string} id - Store ID (MongoDB ObjectId)
   * 
   * @returns {Promise<{
   *   message: string,
   *   store: {
   *     _id: string,
   *     name: string,
   *     owner: {
   *       _id: string,
   *       name: string,
   *       email: string,
   *       status: "invited" | "active" | "disabled",
   *       lastLoginAt: string | null
   *     },
   *     address: string,
   *     phone: string,
   *     status: "active" | "inactive",
   *     createdBy: string,
   *     createdAt: string,
   *     updatedAt: string
   *   }
   * }>}
   * 
   * @throws {AxiosError} 404 - Store not found
   * @throws {AxiosError} 500 - Server error
   */
  getStoreById: async (id) => {
    const response = await api.get(`/stores/${id}`)
    return response.data
  },

  /**
   * Update store status (active/inactive toggle)
   * 
   * @param {string} id - Store ID (MongoDB ObjectId)
   * @param {Object} data - Status update data
   * @param {string} data.status - New status: 'active' | 'inactive'
   * 
   * @returns {Promise<{
   *   message: string,
   *   store: {
   *     _id: string,
   *     name: string,
   *     status: "active" | "inactive",
   *     // ...rest of store fields
   *   }
   * }>}
   * 
   * @throws {AxiosError} 400 - Invalid status value
   * @throws {AxiosError} 404 - Store not found
   * @throws {AxiosError} 500 - Server error
   */
  updateStoreStatus: async (id, data) => {
    const response = await api.patch(`/stores/${id}/status`, data)
    return response.data
  },
}

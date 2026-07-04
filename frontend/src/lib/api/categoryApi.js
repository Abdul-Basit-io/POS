/**
 * Category API client - matches backend contract exactly.
 * 
 * Backend endpoints:
 * - GET /api/category - List categories with pagination, search, filters
 * - GET /api/category/:id - Get single category
 * - POST /api/category - Create category
 * - PATCH /api/category/:id - Update category
 * - DELETE /api/category/:id - Delete category
 * 
 * Multi-tenancy:
 * - store_owner: automatically scoped to their store (backend middleware)
 * - admin: can specify store in query/body, or see all stores
 * 
 * All requests use the configured axios instance (withCredentials, interceptors).
 */

import api from '../axios'

export const categoryApi = {
  /**
   * Get paginated list of categories
   * 
   * @param {Object} params - Query parameters
   * @param {string} [params.search] - Search by name (case-insensitive)
   * @param {string} [params.status] - Filter by status: 'active' | 'inactive'
   * @param {string} [params.store] - Filter by store (admin only)
   * @param {string} [params.page='1'] - Page number
   * @param {string} [params.limit='10'] - Items per page (max 100)
   * @param {string} [params.sortBy='createdAt'] - Sort field
   * @param {string} [params.sortOrder='desc'] - Sort direction: 'asc' | 'desc'
   * 
   * @returns {Promise<{
   *   message: string,
   *   categories: Array<{
   *     _id: string,
   *     name: string,
   *     status: string,
   *     store: { _id: string, name: string },
   *     createdBy: { _id: string, name: string, email: string },
   *     updatedBy: { _id: string, name: string, email: string },
   *     createdAt: string,
   *     updatedAt: string
   *   }>,
   *   totalCategories: number,
   *   currentPage: number,
   *   totalPages: number
   * }>}
   */
  getCategories: async (params = {}) => {
    const response = await api.get('/category', { params })
    return response.data
  },

  /**
   * Get single category by ID
   * 
   * @param {string} id - Category ID
   * 
   * @returns {Promise<{
   *   message: string,
   *   category: {
   *     _id: string,
   *     name: string,
   *     status: string,
   *     store: { _id: string, name: string },
   *     createdBy: { _id: string, name: string, email: string },
   *     updatedBy: { _id: string, name: string, email: string },
   *     createdAt: string,
   *     updatedAt: string
   *   }
   * }>}
   * 
   * @throws {AxiosError} 404 - Category not found
   * @throws {AxiosError} 403 - Access denied (wrong store)
   */
  getCategory: async (id) => {
    const response = await api.get(`/category/${id}`)
    return response.data
  },

  /**
   * Create new category
   * 
   * @param {Object} data - Category data
   * @param {string} data.name - Category name (1-100 chars, required)
   * @param {string} [data.status='active'] - Status: 'active' | 'inactive'
   * @param {string} [data.store] - Store ID (admin only, required if admin)
   * 
   * @returns {Promise<{
   *   message: string,
   *   category: Object
   * }>}
   * 
   * @throws {AxiosError} 400 - Store required (admin) or validation error
   * @throws {AxiosError} 404 - Store not found
   * @throws {AxiosError} 409 - Duplicate category name in store
   */
  createCategory: async (data) => {
    const response = await api.post('/category', data)
    return response.data
  },

  /**
   * Update existing category
   * 
   * @param {string} id - Category ID
   * @param {Object} data - Fields to update (at least one required)
   * @param {string} [data.name] - New category name (1-100 chars)
   * @param {string} [data.status] - New status: 'active' | 'inactive'
   * 
   * @returns {Promise<{
   *   message: string,
   *   category: Object
   * }>}
   * 
   * @throws {AxiosError} 404 - Category not found
   * @throws {AxiosError} 403 - Access denied (wrong store)
   * @throws {AxiosError} 409 - Duplicate category name in store
   */
  updateCategory: async (id, data) => {
    const response = await api.patch(`/category/${id}`, data)
    return response.data
  },

  /**
   * Delete category
   * 
   * Restriction: Cannot delete if products are assigned to this category
   * 
   * @param {string} id - Category ID
   * 
   * @returns {Promise<{ message: string }>}
   * 
   * @throws {AxiosError} 404 - Category not found
   * @throws {AxiosError} 403 - Access denied (wrong store)
   * @throws {AxiosError} 409 - Products assigned to category
   */
  deleteCategory: async (id) => {
    const response = await api.delete(`/category/${id}`)
    return response.data
  },
}

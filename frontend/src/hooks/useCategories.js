/**
 * React Query hooks for Category operations.
 * 
 * Provides:
 * - useCategories: List categories with filters, search, pagination
 * - useCategory: Get single category by ID
 * - useCreateCategory: Create new category
 * - useUpdateCategory: Update existing category
 * - useDeleteCategory: Delete category
 * 
 * All hooks handle loading, error states, and cache invalidation automatically.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { categoryApi } from '@/lib/api/categoryApi'
import { toast } from 'react-hot-toast'

/**
 * Query key factory for categories
 */
const categoryKeys = {
  all: ['categories'],
  lists: () => [...categoryKeys.all, 'list'],
  list: (filters) => [...categoryKeys.lists(), filters],
  details: () => [...categoryKeys.all, 'detail'],
  detail: (id) => [...categoryKeys.details(), id],
}

/**
 * Get paginated list of categories
 * 
 * @param {Object} params - Query parameters
 * @param {string} [params.search] - Search by name
 * @param {string} [params.status] - Filter by status
 * @param {string} [params.store] - Filter by store (admin only)
 * @param {number} [params.page=1] - Page number
 * @param {number} [params.limit=10] - Items per page
 * @param {string} [params.sortBy='createdAt'] - Sort field
 * @param {string} [params.sortOrder='desc'] - Sort direction
 * @param {Object} options - React Query options
 */
export const useCategories = (params = {}, options = {}) => {
  return useQuery({
    queryKey: categoryKeys.list(params),
    queryFn: () => categoryApi.getCategories(params),
    ...options,
  })
}

/**
 * Get single category by ID
 * 
 * @param {string} id - Category ID
 * @param {Object} options - React Query options
 */
export const useCategory = (id, options = {}) => {
  return useQuery({
    queryKey: categoryKeys.detail(id),
    queryFn: () => categoryApi.getCategory(id),
    enabled: !!id, // Only run query if ID exists
    ...options,
  })
}

/**
 * Create new category
 * 
 * Automatically invalidates category list cache on success
 */
export const useCreateCategory = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: categoryApi.createCategory,
    onSuccess: (data) => {
      // Invalidate and refetch category list
      queryClient.invalidateQueries({ queryKey: categoryKeys.lists() })
      
      toast.success(data.message || 'Category created successfully')
    },
    onError: (error) => {
      const message = error.response?.data?.message || 'Failed to create category'
      toast.error(message)
    },
  })
}

/**
 * Update existing category
 * 
 * Automatically invalidates category list and detail cache on success
 */
export const useUpdateCategory = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }) => categoryApi.updateCategory(id, data),
    onSuccess: (data, variables) => {
      // Invalidate category list
      queryClient.invalidateQueries({ queryKey: categoryKeys.lists() })
      
      // Invalidate specific category detail
      queryClient.invalidateQueries({ queryKey: categoryKeys.detail(variables.id) })
      
      toast.success(data.message || 'Category updated successfully')
    },
    onError: (error) => {
      const message = error.response?.data?.message || 'Failed to update category'
      toast.error(message)
    },
  })
}

/**
 * Delete category
 * 
 * Automatically invalidates category list cache on success
 */
export const useDeleteCategory = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: categoryApi.deleteCategory,
    onSuccess: (data) => {
      // Invalidate category list
      queryClient.invalidateQueries({ queryKey: categoryKeys.lists() })
      
      toast.success(data.message || 'Category deleted successfully')
    },
    onError: (error) => {
      const message = error.response?.data?.message || 'Failed to delete category'
      toast.error(message)
    },
  })
}

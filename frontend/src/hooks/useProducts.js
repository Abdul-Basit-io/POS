/**
 * React Query hooks for Product operations.
 * 
 * Provides:
 * - useProducts: List products with filters, search, pagination
 * - useProduct: Get single product by ID
 * - useCreateProduct: Create new product
 * - useUpdateProduct: Update existing product
 * - useDeleteProduct: Delete product
 * 
 * All hooks handle loading, error states, and cache invalidation automatically.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { productApi } from '@/lib/api/productApi'
import { toast } from 'react-hot-toast'

/**
 * Query key factory for products
 */
const productKeys = {
  all: ['products'],
  lists: () => [...productKeys.all, 'list'],
  list: (filters) => [...productKeys.lists(), filters],
  details: () => [...productKeys.all, 'detail'],
  detail: (id) => [...productKeys.details(), id],
}

/**
 * Get paginated list of products
 * 
 * @param {Object} params - Query parameters
 * @param {string} [params.search] - Search by name or SKU
 * @param {string} [params.category] - Filter by category ID
 * @param {string} [params.status] - Filter by status
 * @param {string} [params.store] - Filter by store (admin only)
 * @param {number} [params.page=1] - Page number
 * @param {number} [params.limit=10] - Items per page
 * @param {string} [params.sortBy='createdAt'] - Sort field
 * @param {string} [params.sortOrder='desc'] - Sort direction
 * @param {Object} options - React Query options
 */
export const useProducts = (params = {}, options = {}) => {
  return useQuery({
    queryKey: productKeys.list(params),
    queryFn: () => productApi.getProducts(params),
    ...options,
  })
}

/**
 * Get single product by ID
 * 
 * @param {string} id - Product ID
 * @param {Object} options - React Query options
 */
export const useProduct = (id, options = {}) => {
  return useQuery({
    queryKey: productKeys.detail(id),
    queryFn: () => productApi.getProduct(id),
    enabled: !!id, // Only run query if ID exists
    ...options,
  })
}

/**
 * Create new product
 * 
 * Automatically invalidates product list cache on success
 */
export const useCreateProduct = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: productApi.createProduct,
    onSuccess: (data) => {
      // Invalidate and refetch product list
      queryClient.invalidateQueries({ queryKey: productKeys.lists() })
      
      toast.success(data.message || 'Product created successfully')
    },
    onError: (error) => {
      const message = error.response?.data?.message || 'Failed to create product'
      toast.error(message)
    },
  })
}

/**
 * Update existing product
 * 
 * Automatically invalidates product list and detail cache on success
 */
export const useUpdateProduct = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }) => productApi.updateProduct(id, data),
    onSuccess: (data, variables) => {
      // Invalidate product list
      queryClient.invalidateQueries({ queryKey: productKeys.lists() })
      
      // Invalidate specific product detail
      queryClient.invalidateQueries({ queryKey: productKeys.detail(variables.id) })
      
      toast.success(data.message || 'Product updated successfully')
    },
    onError: (error) => {
      const message = error.response?.data?.message || 'Failed to update product'
      toast.error(message)
    },
  })
}

/**
 * Delete product
 * 
 * Automatically invalidates product list cache on success
 */
export const useDeleteProduct = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: productApi.deleteProduct,
    onSuccess: (data) => {
      // Invalidate product list
      queryClient.invalidateQueries({ queryKey: productKeys.lists() })
      
      toast.success(data.message || 'Product deleted successfully')
    },
    onError: (error) => {
      const message = error.response?.data?.message || 'Failed to delete product'
      toast.error(message)
    },
  })
}

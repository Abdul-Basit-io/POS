/**
 * React Query hooks for Store operations (Admin only).
 * 
 * Provides:
 * - useStores: List stores with filters, search, pagination
 * - useStore: Get single store by ID
 * - useCreateStore: Create new store (also creates owner and sends invite)
 * - useUpdateStoreStatus: Update store status (active/inactive)
 * 
 * All hooks handle loading, error states, and cache invalidation automatically.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { storeApi } from '@/lib/api/storeApi'
import { toast } from 'react-hot-toast'

/**
 * Query key factory for stores
 */
const storeKeys = {
  all: ['stores'],
  lists: () => [...storeKeys.all, 'list'],
  list: (filters) => [...storeKeys.lists(), filters],
  details: () => [...storeKeys.all, 'detail'],
  detail: (id) => [...storeKeys.details(), id],
}

/**
 * Get paginated list of stores (Admin only)
 * 
 * @param {Object} params - Query parameters
 * @param {string} [params.search] - Search by store name
 * @param {string} [params.status] - Filter by status: 'active' | 'inactive'
 * @param {string} [params.page='1'] - Page number
 * @param {string} [params.limit='10'] - Items per page
 * @param {string} [params.sortBy='createdAt'] - Sort field
 * @param {string} [params.sortOrder='desc'] - Sort direction: 'asc' | 'desc'
 * @param {Object} options - React Query options
 */
export const useStores = (params = {}, options = {}) => {
  return useQuery({
    queryKey: storeKeys.list(params),
    queryFn: () => storeApi.getStores(params),
    ...options,
  })
}

/**
 * Get single store by ID (Admin only)
 * 
 * @param {string} id - Store ID
 * @param {Object} options - React Query options
 */
export const useStore = (id, options = {}) => {
  return useQuery({
    queryKey: storeKeys.detail(id),
    queryFn: () => storeApi.getStoreById(id),
    enabled: !!id, // Only run query if ID exists
    ...options,
  })
}

/**
 * Create new store and owner account (Admin only)
 * 
 * Automatically invalidates store list cache on success.
 * Handles inviteEmailSent flag to show appropriate success message.
 */
export const useCreateStore = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: storeApi.createStore,
    onSuccess: (data) => {
      // Invalidate and refetch store list
      queryClient.invalidateQueries({ queryKey: storeKeys.lists() })

      // Show appropriate success message based on email delivery
      if (data.inviteEmailSent) {
        toast.success(
          'Store created successfully! Invitation email has been sent to the owner.',
          { duration: 5000 }
        )
      } else {
        toast(
          'Store created successfully. However, the invitation email could not be sent. Please resend it manually.',
          {
            icon: '⚠️',
            duration: 7000,
            style: {
              background: 'hsl(var(--warning))',
              color: 'hsl(var(--warning-foreground))',
            },
          }
        )
      }
    },
    onError: (error) => {
      const status = error.response?.status
      const message = error.response?.data?.message

      if (status === 409) {
        // Email already exists
        toast.error(message || 'A user with this email already exists')
      } else {
        // Generic error
        toast.error(message || 'Failed to create store. Please try again.')
      }
    },
  })
}

/**
 * Update store status (Admin only)
 * 
 * Automatically invalidates store list and detail cache on success.
 */
export const useUpdateStoreStatus = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, status }) => storeApi.updateStoreStatus(id, { status }),
    onSuccess: (data, variables) => {
      // Invalidate store list
      queryClient.invalidateQueries({ queryKey: storeKeys.lists() })

      // Invalidate specific store detail
      queryClient.invalidateQueries({ queryKey: storeKeys.detail(variables.id) })

      const statusText = variables.status === 'active' ? 'activated' : 'deactivated'
      toast.success(`Store ${statusText} successfully`)
    },
    onError: (error) => {
      const status = error.response?.status
      const message = error.response?.data?.message

      if (status === 404) {
        toast.error('Store not found')
      } else if (status === 400) {
        toast.error('Invalid status value')
      } else {
        toast.error(message || 'Failed to update store status')
      }
    },
  })
}

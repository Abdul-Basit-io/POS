/**
 * CategoryDialog - Create/Edit category dialog
 * 
 * Features:
 * - Dual mode: create new or edit existing
 * - Form validation using react-hook-form + zod
 * - Status toggle (active/inactive)
 * - Automatic cache invalidation on success
 * 
 * Backend contract:
 * POST /categories { name, status? }
 * PATCH /categories/:id { name?, status? }
 */

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { useCreateCategory, useUpdateCategory } from '@/hooks/useCategories'

// Validation schema - matches backend validation exactly
const categorySchema = z.object({
  name: z
    .string()
    .min(1, 'Category name is required')
    .max(100, 'Category name cannot exceed 100 characters')
    .trim(),
  status: z.enum(['active', 'inactive'], {
    required_error: 'Status is required',
  }),
})

export const CategoryDialog = ({ open, onOpenChange, category = null }) => {
  const isEditing = !!category

  // Form setup
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: '',
      status: 'active',
    },
  })

  const statusValue = watch('status')

  // Mutations
  const createCategory = useCreateCategory()
  const updateCategory = useUpdateCategory()

  const isPending = createCategory.isPending || updateCategory.isPending

  // Reset form when dialog opens/closes or category changes
  useEffect(() => {
    if (open) {
      if (category) {
        // Edit mode - populate form
        reset({
          name: category.name,
          status: category.status,
        })
      } else {
        // Create mode - reset to defaults
        reset({
          name: '',
          status: 'active',
        })
      }
    }
  }, [open, category, reset])

  // Form submit handler
  const onSubmit = async (data) => {
    try {
      if (isEditing) {
        // Update existing category
        await updateCategory.mutateAsync({
          id: category._id,
          data,
        })
      } else {
        // Create new category
        await createCategory.mutateAsync(data)
      }

      // Close dialog on success
      onOpenChange(false)
    } catch (error) {
      // Error handling is done in the hooks via toast
      console.error('Category operation failed:', error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Edit Category' : 'Create Category'}</DialogTitle>
            <DialogDescription>
              {isEditing
                ? 'Update the category details below.'
                : 'Add a new category to organize your products.'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* Name Field */}
            <div className="grid gap-2">
              <Label htmlFor="name">
                Category Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                placeholder="e.g., Electronics, Clothing"
                {...register('name')}
                disabled={isPending}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>

            {/* Status Field */}
            <div className="grid gap-2">
              <Label htmlFor="status">
                Status <span className="text-destructive">*</span>
              </Label>
              <Select
                value={statusValue}
                onValueChange={(value) => setValue('status', value)}
                disabled={isPending}
              >
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              {errors.status && (
                <p className="text-sm text-destructive">{errors.status.message}</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Spinner size="sm" className="mr-2" />}
              {isEditing ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

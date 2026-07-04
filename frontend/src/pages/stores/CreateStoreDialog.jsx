/**
 * CreateStoreDialog - Create new store and owner account
 * 
 * Features:
 * - Creates store + store_owner in single transaction
 * - Sends invitation email to owner
 * - Form validation using react-hook-form + zod
 * - Shows email delivery status after creation
 * - Handles duplicate email error
 * 
 * Backend contract:
 * POST /stores { storeName, ownerName, ownerEmail, address?, phone? }
 * 
 * Response includes inviteEmailSent flag to indicate email delivery status
 */

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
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
import { Spinner } from '@/components/ui/spinner'
import { createStoreSchema } from '@/lib/validationSchemas'
import { useCreateStore } from '@/hooks/useStores'

export const CreateStoreDialog = ({ open, onOpenChange }) => {
  // Form setup
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createStoreSchema),
    defaultValues: {
      storeName: '',
      ownerName: '',
      ownerEmail: '',
      address: '',
      phone: '',
    },
  })

  // Mutation
  const createStore = useCreateStore()
  const isPending = createStore.isPending

  // Reset form when dialog opens/closes
  useEffect(() => {
    if (open) {
      reset({
        storeName: '',
        ownerName: '',
        ownerEmail: '',
        address: '',
        phone: '',
      })
    }
  }, [open, reset])

  // Form submit handler
  const onSubmit = async (data) => {
    try {
      await createStore.mutateAsync(data)
      
      // Close dialog on success
      onOpenChange(false)
    } catch (error) {
      // Error handling is done in the hook via toast
      console.error('Store creation failed:', error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogHeader>
            <DialogTitle>Create New Store</DialogTitle>
            <DialogDescription>
              Create a new store and invite the owner. An invitation email will be sent automatically.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* Store Information Section */}
            <div className="space-y-4">
              <h4 className="text-sm font-medium text-muted-foreground">Store Information</h4>
              
              {/* Store Name */}
              <div className="grid gap-2">
                <Label htmlFor="storeName">
                  Store Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="storeName"
                  placeholder="e.g., Downtown Electronics"
                  {...register('storeName')}
                  disabled={isPending}
                />
                {errors.storeName && (
                  <p className="text-sm text-destructive">{errors.storeName.message}</p>
                )}
              </div>

              {/* Address */}
              <div className="grid gap-2">
                <Label htmlFor="address">Store Address (Optional)</Label>
                <Input
                  id="address"
                  placeholder="e.g., 123 Main St, City, State"
                  {...register('address')}
                  disabled={isPending}
                />
                {errors.address && (
                  <p className="text-sm text-destructive">{errors.address.message}</p>
                )}
              </div>

              {/* Phone */}
              <div className="grid gap-2">
                <Label htmlFor="phone">Store Phone (Optional)</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="e.g., +1 234 567 8900"
                  {...register('phone')}
                  disabled={isPending}
                />
                {errors.phone && (
                  <p className="text-sm text-destructive">{errors.phone.message}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Format: 7-15 characters, +, digits, spaces, and dashes allowed
                </p>
              </div>
            </div>

            {/* Owner Information Section */}
            <div className="space-y-4 pt-4 border-t">
              <h4 className="text-sm font-medium text-muted-foreground">Owner Information</h4>
              
              {/* Owner Name */}
              <div className="grid gap-2">
                <Label htmlFor="ownerName">
                  Owner Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="ownerName"
                  placeholder="e.g., John Smith"
                  {...register('ownerName')}
                  disabled={isPending}
                />
                {errors.ownerName && (
                  <p className="text-sm text-destructive">{errors.ownerName.message}</p>
                )}
              </div>

              {/* Owner Email */}
              <div className="grid gap-2">
                <Label htmlFor="ownerEmail">
                  Owner Email <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="ownerEmail"
                  type="email"
                  placeholder="e.g., john@example.com"
                  {...register('ownerEmail')}
                  disabled={isPending}
                />
                {errors.ownerEmail && (
                  <p className="text-sm text-destructive">{errors.ownerEmail.message}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  An invitation email will be sent to this address
                </p>
              </div>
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
              Create Store & Send Invite
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

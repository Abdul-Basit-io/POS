/**
 * StoreDetail - View detailed information about a store (Admin only)
 * 
 * Features:
 * - Display store information (name, address, phone, status)
 * - Display owner information (name, email, status, last login)
 * - Toggle store status (active/inactive)
 * - Show creation metadata
 * - Back navigation to store list
 * 
 * Backend contract:
 * GET /stores/:id
 * PATCH /stores/:id/status
 */

import { useParams, useNavigate } from 'react-router-dom'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { ArrowLeft, Store as StoreIcon, User, MapPin, Phone, Calendar, CheckCircle2, XCircle } from 'lucide-react'
import { useStore, useUpdateStoreStatus } from '@/hooks/useStores'
import { formatDate } from '@/lib/utils'
import Swal from 'sweetalert2'
import withReactContent from 'sweetalert2-react-content'

const MySwal = withReactContent(Swal)

export const StoreDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()

  // Fetch store data
  const { data, isLoading, isError, error } = useStore(id)

  // Status update mutation
  const updateStoreStatus = useUpdateStoreStatus()

  // Handlers
  const handleBack = () => {
    navigate('/admin/stores')
  }

  const handleStatusToggle = async () => {
    if (!data?.store) return

    const store = data.store
    const newStatus = store.status === 'active' ? 'inactive' : 'active'
    const actionText = newStatus === 'active' ? 'activate' : 'deactivate'

    const result = await MySwal.fire({
      title: `${actionText.charAt(0).toUpperCase() + actionText.slice(1)} Store?`,
      html: `
        <p>Are you sure you want to ${actionText} <strong>${store.name}</strong>?</p>
        <p class="text-sm text-muted-foreground mt-2">
          ${newStatus === 'inactive' 
            ? 'The store owner will not be able to access their account while inactive.' 
            : 'The store owner will regain access to their account.'}
        </p>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: `Yes, ${actionText}`,
      cancelButtonText: 'Cancel',
      confirmButtonColor: newStatus === 'active' ? 'hsl(var(--success))' : 'hsl(var(--destructive))',
      cancelButtonColor: 'hsl(var(--secondary))',
      reverseButtons: true,
    })

    if (result.isConfirmed) {
      updateStoreStatus.mutate({ id: store._id, status: newStatus })
    }
  }

  // Get badge variants
  const getStatusBadge = (status) => {
    return status === 'active' ? 'success' : 'secondary'
  }

  const getOwnerStatusBadge = (ownerStatus) => {
    switch (ownerStatus) {
      case 'active':
        return <Badge variant="success">Active</Badge>
      case 'invited':
        return <Badge variant="warning">Invited</Badge>
      case 'disabled':
        return <Badge variant="destructive">Disabled</Badge>
      default:
        return <Badge variant="secondary">{ownerStatus}</Badge>
    }
  }

  return (
    <DashboardLayout pageTitle="Store Details">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={handleBack}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Stores
          </Button>

          {data?.store && (
            <Button
              variant={data.store.status === 'active' ? 'destructive' : 'default'}
              onClick={handleStatusToggle}
              disabled={updateStoreStatus.isPending}
            >
              {updateStoreStatus.isPending ? (
                <>
                  <Spinner size="sm" className="mr-2" />
                  Updating...
                </>
              ) : (
                <>
                  {data.store.status === 'active' ? (
                    <>
                      <XCircle className="h-4 w-4 mr-2" />
                      Deactivate Store
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Activate Store
                    </>
                  )}
                </>
              )}
            </Button>
          )}
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex justify-center items-center py-12">
            <Spinner className="h-8 w-8" />
          </div>
        )}

        {/* Error State */}
        {isError && (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-12">
                <p className="text-sm text-destructive">
                  {error?.response?.status === 404 
                    ? 'Store not found' 
                    : error?.response?.data?.message || 'Failed to load store details'}
                </p>
                <Button variant="outline" onClick={handleBack} className="mt-4">
                  Back to Stores
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Store Details */}
        {!isLoading && !isError && data?.store && (
          <>
            {/* Store Information Card */}
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <StoreIcon className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-2xl">{data.store.name}</CardTitle>
                      <CardDescription className="mt-1.5">
                        Store Information
                      </CardDescription>
                    </div>
                  </div>
                  <Badge variant={getStatusBadge(data.store.status)} className="text-sm px-3 py-1">
                    {data.store.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6 md:grid-cols-2">
                  {/* Address */}
                  <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Address</p>
                      <p className="text-sm mt-1">
                        {data.store.address || 'Not provided'}
                      </p>
                    </div>
                  </div>

                  {/* Phone */}
                  <div className="flex items-start gap-3">
                    <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Phone</p>
                      <p className="text-sm mt-1">
                        {data.store.phone || 'Not provided'}
                      </p>
                    </div>
                  </div>

                  {/* Created Date */}
                  <div className="flex items-start gap-3">
                    <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Created Date</p>
                      <p className="text-sm mt-1">
                        {formatDate(data.store.createdAt)}
                      </p>
                    </div>
                  </div>

                  {/* Last Updated */}
                  <div className="flex items-start gap-3">
                    <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Last Updated</p>
                      <p className="text-sm mt-1">
                        {formatDate(data.store.updatedAt)}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Owner Information Card */}
            <Card>
              <CardHeader>
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <User className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <CardTitle>Store Owner</CardTitle>
                    <CardDescription className="mt-1.5">
                      Owner account information
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {data.store.owner ? (
                  <div className="grid gap-6 md:grid-cols-2">
                    {/* Owner Name */}
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Name</p>
                      <p className="text-sm mt-1">{data.store.owner.name}</p>
                    </div>

                    {/* Owner Email */}
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Email</p>
                      <p className="text-sm mt-1">{data.store.owner.email}</p>
                    </div>

                    {/* Owner Status */}
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-2">Account Status</p>
                      {getOwnerStatusBadge(data.store.owner.status)}
                      {data.store.owner.status === 'invited' && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Owner has not yet set their password
                        </p>
                      )}
                    </div>

                    {/* Last Login */}
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Last Login</p>
                      <p className="text-sm mt-1">
                        {data.store.owner.lastLoginAt 
                          ? formatDate(data.store.owner.lastLoginAt)
                          : 'Never'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No owner information available
                  </p>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  )
}

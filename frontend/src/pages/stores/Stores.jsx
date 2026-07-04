/**
 * Stores Page - List and manage stores (Admin only)
 * 
 * Features:
 * - Paginated table with search and filters
 * - Create new store (dialog)
 * - View store details (navigate to detail page)
 * - Update store status (active/inactive toggle)
 * - Shows owner information (name, email, status, last login)
 * 
 * Backend contract:
 * GET /stores?search=&status=&page=&limit=&sortBy=&sortOrder=
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Spinner } from '@/components/ui/spinner'
import { Plus, Search, Eye, MoreVertical, CheckCircle2, XCircle, ChevronLeft, ChevronRight } from 'lucide-react'
import { useStores, useUpdateStoreStatus } from '@/hooks/useStores'
import { CreateStoreDialog } from './CreateStoreDialog'
import Swal from 'sweetalert2'
import withReactContent from 'sweetalert2-react-content'
import { formatDate } from '@/lib/utils'

const MySwal = withReactContent(Swal)

export const Stores = () => {
  const navigate = useNavigate()

  // Filters state
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [limit] = useState(10)

  // Dialog state
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)

  // Build query params
  const queryParams = {
    page: page.toString(),
    limit: limit.toString(),
    sortBy: 'createdAt',
    sortOrder: 'desc',
  }

  if (search.trim()) {
    queryParams.search = search.trim()
  }

  if (status !== 'all') {
    queryParams.status = status
  }

  // Fetch stores
  const { data, isLoading, isError, error } = useStores(queryParams)

  // Status update mutation
  const updateStoreStatus = useUpdateStoreStatus()

  // Handlers
  const handleCreateClick = () => {
    setIsCreateDialogOpen(true)
  }

  const handleViewClick = (storeId) => {
    navigate(`/admin/stores/${storeId}`)
  }

  const handleStatusToggle = async (store) => {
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

  const handleSearchChange = (e) => {
    setSearch(e.target.value)
    setPage(1)
  }

  const handleStatusChange = (value) => {
    setStatus(value)
    setPage(1)
  }

  const handlePreviousPage = () => {
    setPage((prev) => Math.max(1, prev - 1))
  }

  const handleNextPage = () => {
    if (data && page < data.totalPages) {
      setPage((prev) => prev + 1)
    }
  }

  // Get badge variant for status
  const getStatusBadge = (statusValue) => {
    return statusValue === 'active' ? 'success' : 'secondary'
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
    <DashboardLayout pageTitle="Stores">
      <div className="space-y-6">
        {/* Header Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <div>
              <CardTitle>Store Management</CardTitle>
              <CardDescription className="mt-1.5">
                Manage stores and their owners
              </CardDescription>
            </div>
            <Button onClick={handleCreateClick}>
              <Plus className="h-4 w-4 mr-2" />
              Create Store
            </Button>
          </CardHeader>
        </Card>

        {/* Filters & Table Card */}
        <Card>
          <CardContent className="pt-6">
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              {/* Search */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search stores by name..."
                  value={search}
                  onChange={handleSearchChange}
                  className="pl-9"
                />
              </div>

              {/* Status Filter */}
              <Select value={status} onValueChange={handleStatusChange}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Loading State */}
            {isLoading && (
              <div className="flex justify-center items-center py-12">
                <Spinner className="h-8 w-8" />
              </div>
            )}

            {/* Error State */}
            {isError && (
              <div className="text-center py-12">
                <p className="text-sm text-destructive">
                  {error?.response?.data?.message || 'Failed to load stores'}
                </p>
              </div>
            )}

            {/* Data Table */}
            {!isLoading && !isError && data && (
              <>
                {data.stores.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-sm text-muted-foreground">
                      {search || status !== 'all'
                        ? 'No stores found matching your filters'
                        : 'No stores yet. Create your first store to get started.'}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="rounded-md border overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Store Name</TableHead>
                            <TableHead>Owner Name</TableHead>
                            <TableHead>Owner Email</TableHead>
                            <TableHead>Store Status</TableHead>
                            <TableHead>Owner Status</TableHead>
                            <TableHead>Last Login</TableHead>
                            <TableHead>Created</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {data.stores.map((store) => (
                            <TableRow key={store._id}>
                              <TableCell className="font-medium">{store.name}</TableCell>
                              <TableCell>{store.owner?.name || 'N/A'}</TableCell>
                              <TableCell className="text-muted-foreground">
                                {store.owner?.email || 'N/A'}
                              </TableCell>
                              <TableCell>
                                <Badge variant={getStatusBadge(store.status)}>
                                  {store.status}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                {getOwnerStatusBadge(store.owner?.status)}
                              </TableCell>
                              <TableCell className="text-muted-foreground text-sm">
                                {store.owner?.lastLoginAt 
                                  ? formatDate(store.owner.lastLoginAt)
                                  : 'Never'}
                              </TableCell>
                              <TableCell className="text-muted-foreground text-sm">
                                {formatDate(store.createdAt)}
                              </TableCell>
                              <TableCell className="text-right">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => handleViewClick(store._id)}>
                                      <Eye className="mr-2 h-4 w-4" />
                                      View Details
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    {store.status === 'active' ? (
                                      <DropdownMenuItem 
                                        onClick={() => handleStatusToggle(store)}
                                        className="text-destructive focus:text-destructive"
                                      >
                                        <XCircle className="mr-2 h-4 w-4" />
                                        Deactivate Store
                                      </DropdownMenuItem>
                                    ) : (
                                      <DropdownMenuItem 
                                        onClick={() => handleStatusToggle(store)}
                                        className="text-success focus:text-success"
                                      >
                                        <CheckCircle2 className="mr-2 h-4 w-4" />
                                        Activate Store
                                      </DropdownMenuItem>
                                    )}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>

                    {/* Pagination */}
                    <div className="flex items-center justify-between mt-4">
                      <div className="text-sm text-muted-foreground">
                        Showing {(page - 1) * limit + 1} to{' '}
                        {Math.min(page * limit, data.totalStores)} of {data.totalStores}{' '}
                        stores
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handlePreviousPage}
                          disabled={page === 1}
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </Button>

                        <div className="text-sm">
                          Page {page} of {data.totalPages}
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleNextPage}
                          disabled={page >= data.totalPages}
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create Store Dialog */}
      <CreateStoreDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
      />
    </DashboardLayout>
  )
}

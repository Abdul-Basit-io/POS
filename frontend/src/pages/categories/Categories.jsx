/**
 * Categories Page - List and manage categories
 * 
 * Features:
 * - Paginated table with search and filters
 * - Create new category (dialog)
 * - Edit category (dialog)
 * - Delete category (with confirmation)
 * - Status badges (active/inactive)
 * 
 * Backend contract:
 * GET /categories?search=&status=&page=&limit=&sortBy=&sortOrder=
 */

import { useState } from 'react'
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
import { Spinner } from '@/components/ui/spinner'
import { Plus, Search, Edit, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import { useCategories, useDeleteCategory } from '@/hooks/useCategories'
import { CategoryDialog } from './CategoryDialog'
import Swal from 'sweetalert2'
import withReactContent from 'sweetalert2-react-content'
import { formatDate } from '@/lib/utils'

const MySwal = withReactContent(Swal)

export const Categories = () => {
  // Filters state
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [limit] = useState(10)

  // Dialog state
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)

  // Build query params - only include non-empty values to match backend expectations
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

  // Fetch categories
  const { data, isLoading, isError, error } = useCategories(queryParams)

  // Delete mutation
  const deleteCategory = useDeleteCategory()

  // Handlers
  const handleCreateClick = () => {
    setEditingCategory(null)
    setIsDialogOpen(true)
  }

  const handleEditClick = (category) => {
    setEditingCategory(category)
    setIsDialogOpen(true)
  }

  const handleDeleteClick = async (category) => {
    const result = await MySwal.fire({
      title: 'Delete Category?',
      html: `
        <p>Are you sure you want to delete <strong>${category.name}</strong>?</p>
        <p class="text-sm text-muted-foreground mt-2">This action cannot be undone.</p>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      reverseButtons: true,
    })

    if (result.isConfirmed) {
      deleteCategory.mutate(category._id)
    }
  }

  const handleSearchChange = (e) => {
    setSearch(e.target.value)
    setPage(1) // Reset to first page on search
  }

  const handleStatusChange = (value) => {
    setStatus(value)
    setPage(1) // Reset to first page on filter
  }

  const handlePreviousPage = () => {
    setPage((prev) => Math.max(1, prev - 1))
  }

  const handleNextPage = () => {
    if (data && page < data.totalPages) {
      setPage((prev) => prev + 1)
    }
  }

  return (
    <DashboardLayout pageTitle="Categories">
      <div className="space-y-6">
        {/* Header Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <div>
              <CardTitle>Categories</CardTitle>
              <CardDescription className="mt-1.5">
                Manage product categories for your store
              </CardDescription>
            </div>
            <Button onClick={handleCreateClick}>
              <Plus className="h-4 w-4 mr-2" />
              Add Category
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
                  placeholder="Search categories..."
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
                <Spinner size="lg" />
              </div>
            )}

            {/* Error State */}
            {isError && (
              <div className="text-center py-12">
                <p className="text-sm text-destructive">
                  {error?.response?.data?.message || 'Failed to load categories'}
                </p>
              </div>
            )}

            {/* Data Table */}
            {!isLoading && !isError && data && (
              <>
                {data.categories.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-sm text-muted-foreground">
                      {search || status !== 'all'
                        ? 'No categories found matching your filters'
                        : 'No categories yet. Create your first category to get started.'}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Created</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {data.categories.map((category) => (
                            <TableRow key={category._id}>
                              <TableCell className="font-medium">{category.name}</TableCell>
                              <TableCell>
                                <Badge
                                  variant={category.status === 'active' ? 'success' : 'secondary'}
                                >
                                  {category.status}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-muted-foreground text-sm">
                                {formatDate(category.createdAt)}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleEditClick(category)}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleDeleteClick(category)}
                                    disabled={deleteCategory.isPending}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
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
                        {Math.min(page * limit, data.totalCategories)} of {data.totalCategories}{' '}
                        categories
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

      {/* Create/Edit Dialog */}
      <CategoryDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        category={editingCategory}
      />
    </DashboardLayout>
  )
}

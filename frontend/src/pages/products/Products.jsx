/**
 * Products Page - List and manage products
 * 
 * Features:
 * - Paginated table with search and filters
 * - Create new product (dialog)
 * - Edit product (dialog)
 * - Delete product (with confirmation)
 * - Status badges (active/inactive)
 * - Category filter
 * - Stock level display
 * 
 * Backend contract:
 * GET /product?search=&category=&status=&page=&limit=&sortBy=&sortOrder=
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
import { Plus, Search, Edit, Trash2, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react'
import { useProducts, useDeleteProduct } from '@/hooks/useProducts'
import { useCategories } from '@/hooks/useCategories'
import { ProductDialog } from './ProductDialog'
import Swal from 'sweetalert2'
import withReactContent from 'sweetalert2-react-content'
import { formatDate, formatCurrency } from '@/lib/utils'

const MySwal = withReactContent(Swal)

export const Products = () => {
  // Filters state
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [limit] = useState(10)

  // Dialog state
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)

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

  if (category !== 'all') {
    queryParams.category = category
  }

  if (status !== 'all') {
    queryParams.status = status
  }

  // Fetch products
  const { data, isLoading, isError, error } = useProducts(queryParams)

  // Fetch categories for filter dropdown
  const { data: categoriesData } = useCategories({ limit: '100', status: 'active' })

  // Delete mutation
  const deleteProduct = useDeleteProduct()

  // Handlers
  const handleCreateClick = () => {
    setEditingProduct(null)
    setIsDialogOpen(true)
  }

  const handleEditClick = (product) => {
    setEditingProduct(product)
    setIsDialogOpen(true)
  }

  const handleDeleteClick = async (product) => {
    const result = await MySwal.fire({
      title: 'Delete Product?',
      html: `
        <p>Are you sure you want to delete <strong>${product.name}</strong>?</p>
        <p class="text-sm text-muted-foreground mt-2">SKU: ${product.sku}</p>
        <p class="text-sm text-destructive mt-2">This action cannot be undone unless the product has sale history.</p>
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
      deleteProduct.mutate(product._id)
    }
  }

  const handleSearchChange = (e) => {
    setSearch(e.target.value)
    setPage(1)
  }

  const handleCategoryChange = (value) => {
    setCategory(value)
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

  // Stock level indicator
  const getStockBadge = (product) => {
    if (product.currentStock === 0) {
      return <Badge variant="destructive">Out of Stock</Badge>
    }
    if (product.currentStock <= product.minimumStock) {
      return <Badge variant="warning">Low Stock</Badge>
    }
    return <Badge variant="success">In Stock</Badge>
  }

  return (
    <DashboardLayout pageTitle="Products">
      <div className="space-y-6">
        {/* Header Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <div>
              <CardTitle>Products</CardTitle>
              <CardDescription className="mt-1.5">
                Manage your product inventory
              </CardDescription>
            </div>
            <Button onClick={handleCreateClick}>
              <Plus className="h-4 w-4 mr-2" />
              Add Product
            </Button>
          </CardHeader>
        </Card>

        {/* Filters & Table Card */}
        <Card>
          <CardContent className="pt-6">
            {/* Filters */}
            <div className="flex flex-col gap-4 mb-6">
              {/* Search */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or SKU..."
                  value={search}
                  onChange={handleSearchChange}
                  className="pl-9"
                />
              </div>

              {/* Category and Status Filters */}
              <div className="flex flex-col sm:flex-row gap-4">
                {/* Category Filter */}
                <Select value={category} onValueChange={handleCategoryChange}>
                  <SelectTrigger className="w-full sm:w-[200px]">
                    <SelectValue placeholder="Filter by category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categoriesData?.categories?.map((cat) => (
                      <SelectItem key={cat._id} value={cat._id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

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
                  {error?.response?.data?.message || 'Failed to load products'}
                </p>
              </div>
            )}

            {/* Data Table */}
            {!isLoading && !isError && data && (
              <>
                {data.products.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-sm text-muted-foreground">
                      {search || category !== 'all' || status !== 'all'
                        ? 'No products found matching your filters'
                        : 'No products yet. Create your first product to get started.'}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="rounded-md border overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Product</TableHead>
                            <TableHead>SKU</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Stock</TableHead>
                            <TableHead>Purchase Price</TableHead>
                            <TableHead>Sale Price</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {data.products.map((product) => (
                            <TableRow key={product._id}>
                              <TableCell>
                                <div className="font-medium">{product.name}</div>
                                {product.image && (
                                  <div className="text-xs text-muted-foreground mt-1">
                                    Has image
                                  </div>
                                )}
                              </TableCell>
                              <TableCell className="font-mono text-sm">
                                {product.sku}
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline">
                                  {product.category?.name || 'N/A'}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div className="space-y-1">
                                  {getStockBadge(product)}
                                  <div className="text-xs text-muted-foreground">
                                    {product.currentStock} units
                                    {product.currentStock <= product.minimumStock && (
                                      <span className="flex items-center gap-1 text-warning mt-1">
                                        <AlertTriangle className="h-3 w-3" />
                                        Min: {product.minimumStock}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="text-muted-foreground">
                                {formatCurrency(product.purchasePrice)}
                              </TableCell>
                              <TableCell className="font-medium">
                                {formatCurrency(product.salePrice)}
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant={product.status === 'active' ? 'success' : 'secondary'}
                                >
                                  {product.status}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleEditClick(product)}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleDeleteClick(product)}
                                    disabled={deleteProduct.isPending}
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
                        {Math.min(page * limit, data.totalProducts)} of {data.totalProducts}{' '}
                        products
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
      <ProductDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        product={editingProduct}
      />
    </DashboardLayout>
  )
}

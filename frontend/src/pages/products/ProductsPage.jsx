import { useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { useProducts } from "../../hooks/useProducts";
import { useStoresList } from "../../hooks/useStoresList";
import { useCategoriesList } from "../../hooks/useCategoriesList";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { ProductFormDialog } from "../../components/products/ProductFormDialog";
import { ProductStatusToggle } from "../../components/products/ProductStatusToggle";
import { DeleteProductDialog } from "../../components/products/DeleteProductDialog";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Plus, Pencil, Trash2, ChevronLeft, ChevronRight, Package } from "lucide-react";
import { formatCurrency } from "../../lib/formatters";
import { useNavigate } from "react-router-dom";

export default function ProductsPage() {
    const { user } = useAuth();
    const isAdmin = user?.role === "admin";

    const { data: stores } = useStoresList();
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("all");
    const [storeFilter, setStoreFilter] = useState("all");
    const [categoryFilter, setCategoryFilter] = useState("all");
    const [page, setPage] = useState(1);
    const navigate = useNavigate();

    // Category filter dropdown scopes to whichever store is selected (admin),
    // or the store_owner's own store automatically.
    const { data: categoriesForFilter } = useCategoriesList(
        isAdmin ? (storeFilter !== "all" ? storeFilter : undefined) : undefined
    );

    const [formOpen, setFormOpen] = useState(false);
    const [formMode, setFormMode] = useState("create");
    const [activeProduct, setActiveProduct] = useState(null);
    const [deleteOpen, setDeleteOpen] = useState(false);

    const debouncedSearch = useDebouncedValue(search, 400);

    const { data, isLoading, isError, isFetching } = useProducts({
        search: debouncedSearch || undefined,
        status: status === "all" ? undefined : status,
        category: categoryFilter === "all" ? undefined : categoryFilter,
        store: isAdmin && storeFilter !== "all" ? storeFilter : undefined,
        page,
        limit: 10,
    });

    const resetToFirstPage = () => setPage(1);

    const openCreate = () => {
        setFormMode("create");
        setActiveProduct(null);
        setFormOpen(true);
    };

    const openEdit = (product) => {
        setFormMode("edit");
        setActiveProduct(product);
        setFormOpen(true);
    };

    const openDelete = (product) => {
        setActiveProduct(product);
        setDeleteOpen(true);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Products</h1>
                    <p className="text-sm text-muted-foreground">Manage your product catalog</p>
                </div>
                <Button className="gap-2" onClick={openCreate}>
                    <Plus className="h-4 w-4" />
                    New Product
                </Button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 sm:max-w-xs">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search by name or SKU..."
                        className="pl-8"
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            resetToFirstPage();
                        }}
                    />
                </div>

                <Select
                    value={status}
                    onValueChange={(value) => {
                        setStatus(value);
                        resetToFirstPage();
                    }}
                >
                    <SelectTrigger className="w-[140px]">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                </Select>

                <Select
                    value={categoryFilter}
                    onValueChange={(value) => {
                        setCategoryFilter(value);
                        resetToFirstPage();
                    }}
                >
                    <SelectTrigger className="w-[160px]">
                        <SelectValue placeholder="All Categories" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {categoriesForFilter?.map((cat) => (
                            <SelectItem key={cat._id} value={cat._id}>
                                {cat.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {isAdmin && (
                    <Select
                        value={storeFilter}
                        onValueChange={(value) => {
                            setStoreFilter(value);
                            setCategoryFilter("all"); // categories are store-scoped; reset to avoid a stale cross-store filter
                            resetToFirstPage();
                        }}
                    >
                        <SelectTrigger className="w-[200px]">
                            <SelectValue placeholder="All Stores" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Stores</SelectItem>
                            {stores?.map((store) => (
                                <SelectItem key={store._id} value={store._id}>
                                    {store.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                )}
            </div>

            <Card>
                <CardContent className="p-0">
                    {isLoading ? (
                        <div className="space-y-3 p-6">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <Skeleton key={i} className="h-12 w-full" />
                            ))}
                        </div>
                    ) : isError ? (
                        <p className="p-6 text-center text-sm text-muted-foreground">
                            Failed to load products. Please try again.
                        </p>
                    ) : data.products.length === 0 ? (
                        <div className="flex flex-col items-center gap-2 p-12 text-center">
                            <Package className="h-8 w-8 text-muted-foreground" />
                            <p className="text-sm font-medium">No products found</p>
                            <p className="text-sm text-muted-foreground">
                                {search || status !== "all" || categoryFilter !== "all"
                                    ? "Try adjusting your search or filters."
                                    : "Create your first product to get started."}
                            </p>
                        </div>
                    ) : (
                        <div className={`overflow-x-auto transition-opacity ${isFetching ? "opacity-60" : ""}`}>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Product</TableHead>
                                        <TableHead>SKU</TableHead>
                                        <TableHead>Category</TableHead>
                                        {isAdmin && <TableHead>Store</TableHead>}
                                        <TableHead className="text-right">Stock</TableHead>
                                        <TableHead className="text-right">Price</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {data.products.map((p) => (
                                        <TableRow key={p._id} className="cursor-pointer" onClick={() => navigate(`/products/${p._id}`)}>
                                            <TableCell className="flex items-center gap-2 font-medium">
                                                {p.image ? (
                                                    <img src={p.image} alt="" className="h-8 w-8 rounded object-cover" />
                                                ) : (
                                                    <div className="flex h-8 w-8 items-center justify-center rounded bg-muted">
                                                        <Package className="h-4 w-4 text-muted-foreground" />
                                                    </div>
                                                )}
                                                {p.name}
                                            </TableCell>
                                            <TableCell className="text-sm text-muted-foreground">{p.sku}</TableCell>
                                            <TableCell className="text-sm text-muted-foreground">{p.category?.name}</TableCell>
                                            {isAdmin && <TableCell className="text-sm text-muted-foreground">{p.store?.name}</TableCell>}
                                            <TableCell className="text-right">
                                                <span className={p.currentStock <= p.minimumStock ? "font-medium text-amber-600" : ""}>
                                                    {p.currentStock}
                                                </span>
                                            </TableCell>
                                            <TableCell className="text-right font-medium">{formatCurrency(p.salePrice)}</TableCell>
                                            <TableCell onClick={(e) => e.stopPropagation()}>
                                                <ProductStatusToggle product={p} />
                                            </TableCell>
                                            <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                                                <Button variant="ghost" size="icon" onClick={() => openEdit(p)}>
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon" onClick={() => openDelete(p)}>
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>

            {data && data.totalPages > 1 && (
                <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                        Page {data.currentPage} of {data.totalPages} — {data.totalProducts} products total
                    </p>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                            <ChevronLeft className="h-4 w-4" />
                            Previous
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={page >= data.totalPages}
                            onClick={() => setPage((p) => p + 1)}
                        >
                            Next
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            )}

            <ProductFormDialog open={formOpen} onOpenChange={setFormOpen} mode={formMode} product={activeProduct} />
            <DeleteProductDialog open={deleteOpen} onOpenChange={setDeleteOpen} product={activeProduct} />
        </div>
    );
}
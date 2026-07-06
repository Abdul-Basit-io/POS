import { useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { useCategories } from "../../hooks/useCategories";
import { useStoresList } from "../../hooks/useStoresList";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { CategoryFormDialog } from "../../components/categories/CategoryFormDialog";
import { DeleteCategoryDialog } from "../../components/categories/DeleteCategoryDialog";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Plus, Pencil, Trash2, ChevronLeft, ChevronRight, Boxes } from "lucide-react";
import { formatDate } from "../../lib/formatters";
import { CategoryStatusToggle } from "../../components/categories/CategoryStatusToggle";

export default function CategoriesPage() {
  const { user } = useAuth();
  const { data: stores } = useStoresList();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [storeFilter, setStoreFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState("create");
  const [activeCategory, setActiveCategory] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const debouncedSearch = useDebouncedValue(search, 400);

  const { data, isLoading, isError, isFetching } = useCategories({
    search: debouncedSearch || undefined,
    status: status === "all" ? undefined : status,
    store: user?.role === "admin" && storeFilter !== "all" ? storeFilter : undefined,
    page,
    limit: 10,
  });

  const resetToFirstPage = () => setPage(1);

  const openCreate = () => {
    setFormMode("create");
    setActiveCategory(null);
    setFormOpen(true);
  };

  const openEdit = (category) => {
    setFormMode("edit");
    setActiveCategory(category);
    setFormOpen(true);
  };

  const openDelete = (category) => {
    setActiveCategory(category);
    setDeleteOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Categories</h1>
          <p className="text-sm text-muted-foreground">Organize your products into categories</p>
        </div>
        <Button className="gap-2" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New Category
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search categories..."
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

        {/* Admin-only cross-store filter — store_owner never sees this since
            they're always locked to their own store server-side anyway. */}
        {user?.role === "admin" && (
          <Select
            value={storeFilter}
            onValueChange={(value) => {
              setStoreFilter(value);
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
              Failed to load categories. Please try again.
            </p>
          ) : data.categories.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-12 text-center">
              <Boxes className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm font-medium">No categories found</p>
              <p className="text-sm text-muted-foreground">
                {search || status !== "all" || storeFilter !== "all"
                  ? "Try adjusting your search or filters."
                  : "Create your first category to get started."}
              </p>
            </div>
          ) : (
            <div className={`overflow-x-auto transition-opacity ${isFetching ? "opacity-60" : ""}`}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    {user?.role === "admin" && <TableHead>Store</TableHead>}
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.categories.map((cat) => (
                    <TableRow key={cat._id}>
                      <TableCell className="font-medium">{cat.name}</TableCell>
                      {user?.role === "admin" && (
                        <TableCell className="text-sm text-muted-foreground">
                          {cat.store?.name}
                        </TableCell>
                      )}
                      <TableCell>
                        <CategoryStatusToggle category={cat} />
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(cat.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(cat)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => openDelete(cat)}>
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
            Page {data.currentPage} of {data.totalPages} — {data.totalCategories} categories total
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

      <CategoryFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={formMode}
        category={activeCategory}
      />

      <DeleteCategoryDialog open={deleteOpen} onOpenChange={setDeleteOpen} category={activeCategory} />
    </div>
  );
}
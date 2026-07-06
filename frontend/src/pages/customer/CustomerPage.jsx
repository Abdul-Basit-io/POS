import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useCustomers } from "../../hooks/useCustomers";
import { useStoresList } from "../../hooks/useStoresList";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { CustomerFormDialog } from "@/components/customer/CustomerFormDialog";
import { CustomerStatusToggle } from "../../components/customer/CustomerStatusToggle";
import { DeleteCustomerDialog } from "../../components/customer/DeleteCustomerDialog";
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
import { Search, Plus, Pencil, Trash2, ChevronLeft, ChevronRight, Users } from "lucide-react";

export default function CustomersPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const navigate = useNavigate();

  const { data: stores } = useStoresList();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [storeFilter, setStoreFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState("create");
  const [activeCustomer, setActiveCustomer] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const debouncedSearch = useDebouncedValue(search, 400);

  const { data, isLoading, isError, isFetching } = useCustomers({
    search: debouncedSearch || undefined,
    status: status === "all" ? undefined : status,
    store: isAdmin && storeFilter !== "all" ? storeFilter : undefined,
    page,
    limit: 10,
  });

  const resetToFirstPage = () => setPage(1);

  const openCreate = () => {
    setFormMode("create");
    setActiveCustomer(null);
    setFormOpen(true);
  };

  const openEdit = (customer) => {
    setFormMode("edit");
    setActiveCustomer(customer);
    setFormOpen(true);
  };

  const openDelete = (customer) => {
    setActiveCustomer(customer);
    setDeleteOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Customers</h1>
          <p className="text-sm text-muted-foreground">Manage your customer records</p>
        </div>
        <Button className="gap-2" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New Customer
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, phone, or email..."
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

        {isAdmin && (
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
              Failed to load customers. Please try again.
            </p>
          ) : data.customers.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-12 text-center">
              <Users className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm font-medium">No customers found</p>
              <p className="text-sm text-muted-foreground">
                {search || status !== "all"
                  ? "Try adjusting your search or filters."
                  : "Create your first customer to get started."}
              </p>
            </div>
          ) : (
            <div className={`overflow-x-auto transition-opacity ${isFetching ? "opacity-60" : ""}`}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Email</TableHead>
                    {isAdmin && <TableHead>Store</TableHead>}
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.customers.map((c) => (
                    <TableRow
                      key={c._id}
                      className="cursor-pointer"
                      onClick={() => navigate(`/customers/${c._id}`)}
                    >
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{c.phone}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{c.email || "—"}</TableCell>
                      {isAdmin && (
                        <TableCell className="text-sm text-muted-foreground">{c.store?.name}</TableCell>
                      )}
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <CustomerStatusToggle customer={c} />
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon" onClick={() => openEdit(c)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => openDelete(c)}>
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
            Page {data.currentPage} of {data.totalPages} — {data.totalCustomers} customers total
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

      <CustomerFormDialog open={formOpen} onOpenChange={setFormOpen} mode={formMode} customer={activeCustomer} />
      <DeleteCustomerDialog open={deleteOpen} onOpenChange={setDeleteOpen} customer={activeCustomer} />
    </div>
  );
}
import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useCustomer } from "../../hooks/useCustomers";
import { useAuth } from "../../hooks/useAuth";
import { CustomerStatusToggle } from "@/components/customer/CustomerStatusToggle";
import { CustomerFormDialog } from "../../components/customer/CustomerFormDialog";
import { DeleteCustomerDialog } from "../../components/customer/DeleteCustomerDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Pencil, Trash2, User, Phone, Mail, MapPin } from "lucide-react";
import { formatDateTime } from "../../lib/formatters";

export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: customer, isLoading, isError } = useCustomer(id);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !customer) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 text-center">
        <p className="text-sm font-medium">Customer not found.</p>
        <Button variant="outline" onClick={() => navigate("/customers")}>
          Back to Customers
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/customers")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{customer.name}</h1>
            <p className="text-sm text-muted-foreground">{customer.phone}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </Button>
          <Button variant="outline" size="sm" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="mr-2 h-4 w-4 text-destructive" />
            Delete
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {/* Avatar + status */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex aspect-square w-full items-center justify-center rounded-md bg-muted">
              <User className="h-12 w-12 text-muted-foreground" />
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Status</span>
              <CustomerStatusToggle customer={customer} />
            </div>
          </CardContent>
        </Card>

        {/* Core details */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">Phone</p>
              <p className="flex items-center gap-1.5 text-sm font-medium">
                <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                {customer.phone}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="flex items-center gap-1.5 text-sm font-medium">
                <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                {customer.email || "—"}
              </p>
            </div>
            {user?.role === "admin" && (
              <div>
                <p className="text-xs text-muted-foreground">Store</p>
                <p className="text-sm font-medium">{customer.store?.name}</p>
              </div>
            )}
            <div className="col-span-2">
              <p className="text-xs text-muted-foreground">Address</p>
              <p className="flex items-start gap-1.5 text-sm font-medium">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                {customer.address || "—"}
              </p>
            </div>
            <div className="col-span-2">
              <p className="text-xs text-muted-foreground">Notes</p>
              <p className="text-sm font-medium">{customer.notes || "—"}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Audit trail */}
      <Card>
        <CardHeader>
          <CardTitle>Activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Created by</span>
            <span>
              {customer.createdBy?.name || "—"} · {formatDateTime(customer.createdAt)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Last updated by</span>
            <span>
              {customer.updatedBy?.name || "—"} · {formatDateTime(customer.updatedAt)}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Sales history card goes here once the Sale module exists — same
          slot ProductStockHistoryCard fills on ProductDetailPage. */}

      <CustomerFormDialog open={editOpen} onOpenChange={setEditOpen} mode="edit" customer={customer} />
      <DeleteCustomerDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        customer={customer}
        onDeleted={() => navigate("/customers")}
      />
    </div>
  );
}
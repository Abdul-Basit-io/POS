import { useParams, useNavigate } from "react-router-dom";
import { useStore } from "../../hooks/useStores";
import { StoreStatusToggle } from "../../components/stores/StoreStatusToggle";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Mail, Phone, MapPin, Calendar, Clock } from "lucide-react";
import { formatDate, formatDateTime } from "../../lib/formatters";
import { useResendStoreInvite } from "../../hooks/useStoreMutations";
import toast from "react-hot-toast";

export default function StoreDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: store, isLoading, isError } = useStore(id);
  const resendInvite = useResendStoreInvite(); // ✅ moved up here, before any early return


  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !store) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 text-center">
        <p className="text-sm font-medium">Store not found.</p>
        <Button variant="outline" onClick={() => navigate("/stores")}>
          Back to Stores
        </Button>
      </div>
    );
  }


  const handleResend = async () => {
    try {
      await resendInvite.mutateAsync(store._id);
      toast.success("Invite email resent successfully");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to resend invite.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/stores")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{store.name}</h1>
          <p className="text-sm text-muted-foreground">Store details</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Store Information</CardTitle>
            <StoreStatusToggle store={store} />
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <Badge variant={store.status === "active" ? "default" : "secondary"} className="capitalize">
                {store.status}
              </Badge>
            </div>
            {store.owner?.status === "invited" && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleResend}
                disabled={resendInvite.isPending}
              >
                {resendInvite.isPending ? "Sending..." : "Resend Invite"}
              </Button>
            )}
            {store.address && (
              <div className="flex items-start gap-2 text-sm text-muted-foreground">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                {store.address}
              </div>
            )}
            {store.phone && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Phone className="h-4 w-4 shrink-0" />
                {store.phone}
              </div>
            )}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4 shrink-0" />
              Created {formatDate(store.createdAt)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Owner</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="font-medium">{store.owner?.name}</p>
              <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                <Mail className="h-4 w-4" />
                {store.owner?.email}
              </div>
            </div>
            <Badge variant="outline" className="capitalize">
              {store.owner?.status}
            </Badge>
            {store.owner?.lastLoginAt && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                Last login: {formatDateTime(store.owner.lastLoginAt)}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
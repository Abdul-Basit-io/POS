import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useAuth } from "../../hooks/useAuth";
import { useStoresList } from "../../hooks/useStoresList";
import { useSettings } from "../../hooks/useSettings";
import ResetSettingsDialog from "../../components/settings/ResetSettingsDialog";
import GeneralSettingsForm from "../../components/settings/GeneralSettingsForm";
import BusinessSettingsForm from "../../components/settings/BusinessSettingsForm";
import InvoiceSettingsForm from "../../components/settings/InvoiceSettingsForm";
import TaxSettingsForm from "../../components/settings/TaxSettingsForm";
import InventorySettingsForm from "../../components/settings/InventorySettingsForm";
import SalesSettingsForm from "../../components/settings/SalesSettingsForm";
import AppearanceSettingsForm from "../../components/settings/AppearanceSettingsForm";

export default function SettingsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  // Only admin needs this — store_owner's store is implicit via their token,
  // same split used throughout resolveStoreScope on the backend.
  // useStoresList takes no arguments — it already self-gates to admin-only
  // internally via useAuth(), so calling it here for a store_owner is safe
  // (the query just stays disabled and `stores` stays undefined).
  const [selectedStoreId, setSelectedStoreId] = useState(null);
  const { data: stores } = useStoresList();

  const storeId = isAdmin ? selectedStoreId : undefined;
  const { data: settings, isLoading, isError, error } = useSettings(storeId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Settings</h1>
          <p className="text-sm text-muted-foreground">
            {isAdmin
              ? "Choose a store to view or update its settings."
              : "Manage your store's configuration."}
          </p>
        </div>

        {isAdmin && (
          <div className="space-y-2">
            <Label>Store</Label>
            <Select value={selectedStoreId ?? undefined} onValueChange={setSelectedStoreId}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Select a store" />
              </SelectTrigger>
              <SelectContent>
                {stores?.map((store) => (
                  <SelectItem key={store._id} value={store._id}>
                    {store.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {isAdmin && !selectedStoreId && (
        <p className="text-sm text-muted-foreground">Select a store above to view its settings.</p>
      )}

      {selectedStoreId === null && isAdmin ? null : isLoading ? (
        <p className="text-sm text-muted-foreground">Loading settings...</p>
      ) : isError ? (
        <p className="text-sm text-destructive">
          {error?.response?.data?.message || "Failed to load settings."}
        </p>
      ) : settings ? (
        <>
          <Tabs defaultValue="general">
            <TabsList className="flex-wrap">
              <TabsTrigger value="general">General</TabsTrigger>
              <TabsTrigger value="business">Business</TabsTrigger>
              <TabsTrigger value="invoice">Invoice</TabsTrigger>
              <TabsTrigger value="tax">Tax</TabsTrigger>
              <TabsTrigger value="inventory">Inventory</TabsTrigger>
              <TabsTrigger value="sales">Sales</TabsTrigger>
              <TabsTrigger value="appearance">Appearance</TabsTrigger>
            </TabsList>

            <TabsContent value="general">
              <GeneralSettingsForm settings={settings} storeId={storeId} />
            </TabsContent>
            <TabsContent value="business">
              <BusinessSettingsForm settings={settings} storeId={storeId} />
            </TabsContent>
            <TabsContent value="invoice">
              <InvoiceSettingsForm settings={settings} storeId={storeId} />
            </TabsContent>
            <TabsContent value="tax">
              <TaxSettingsForm settings={settings} storeId={storeId} />
            </TabsContent>
            <TabsContent value="inventory">
              <InventorySettingsForm settings={settings} storeId={storeId} />
            </TabsContent>
            <TabsContent value="sales">
              <SalesSettingsForm settings={settings} storeId={storeId} />
            </TabsContent>
            <TabsContent value="appearance">
              <AppearanceSettingsForm settings={settings} storeId={storeId} />
            </TabsContent>
          </Tabs>

          <div className="flex justify-end border-t pt-4">
            <ResetSettingsDialog storeId={storeId} />
          </div>
        </>
      ) : null}
    </div>
  );
}
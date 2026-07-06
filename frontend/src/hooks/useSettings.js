import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import api from "../lib/axios";
import { useAuth } from "./useAuth";

// Settings has no dropdown/list variant like Stores does — it's always
// exactly one document per store, so there's just this one query.
//
// storeId is only meaningful for admin (their store-picker selection).
// store_owner always ignores it — the backend resolves their own store
// from the access token regardless of what's passed, and query-param
// scoping for them isn't just unnecessary, it's actively rejected with a
// 403 if it doesn't match their own store (see resolveStoreScope).
export function useSettings(storeId) {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  return useQuery({
    queryKey: ["settings", isAdmin ? storeId ?? null : "own"],
    queryFn: async () => {
      const params = isAdmin && storeId ? { store: storeId } : undefined;
      const { data } = await api.get("/settings", { params });
      return data.settings;
    },
    // Admin must pick a store before there's anything to fetch — don't fire
    // a request that the backend will just 400 on ("Store is required").
    enabled: isAdmin ? Boolean(storeId) : true,
  });
}

export function useUpdateSettings(storeId) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  return useMutation({
    // payload is a single group, e.g. { general: { storeName: "..." } } —
    // each tab submits only its own group, matching the backend's partial-
    // update-by-group behavior in updateSettingsByStore.
    mutationFn: async (payload) => {
      const params = isAdmin && storeId ? { store: storeId } : undefined;
      const { data } = await api.patch("/settings", payload, { params });
      return data.settings;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      toast.success("Settings updated");
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Failed to update settings";
      toast.error(message);
    },
  });
}

export function useResetSettings(storeId) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  return useMutation({
    // Whole-document reset only — the backend has no per-group reset
    // endpoint (resetSettingsByStore resets every editable group in one
    // call), so there is deliberately no "group" argument here.
    mutationFn: async () => {
      const params = isAdmin && storeId ? { store: storeId } : undefined;
      const { data } = await api.post("/settings/reset", {}, { params });
      return data.settings;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      toast.success("Settings reset to default");
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Failed to reset settings";
      toast.error(message);
    },
  });
}
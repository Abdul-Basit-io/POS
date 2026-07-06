import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/axios";

export function useCreateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => {
      const { data } = await api.post("/customer", payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }) => {
      const { data } = await api.patch(`/customer/${id}`, payload);
      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["customers", "list"] });
      queryClient.invalidateQueries({ queryKey: ["customers", "detail", variables.id] });
    },
  });
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const { data } = await api.delete(`/customer/${id}`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });
}

// Backs POST /customer/quick-create — the POS Sale-screen "add customer on
// the fly" flow. Returns { exists, customer }: `exists: true` means the
// phone number already matched someone in this store and no new record was
// created. Kept here so it's ready, but not used by any page yet since the
// Sale module doesn't exist.
export function useQuickCreateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => {
      const { data } = await api.post("/customer/quick-create", payload);
      return data;
    },
    onSuccess: (data) => {
      // Only a genuinely new customer changes the list — a matched existing
      // customer doesn't need a refetch.
      if (!data.exists) {
        queryClient.invalidateQueries({ queryKey: ["customers"] });
      }
    },
  });
}
import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/axios";

export function useCreateStore() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload) => {
      const { data } = await api.post("/stores", payload);
      return data;
    },
    onSuccess: () => {
      // Also invalidates the dashboard's store dropdown list, which shares
      // the /stores endpoint under a different query key.
      queryClient.invalidateQueries({ queryKey: ["stores"] });
    },
  });
}

export function useUpdateStoreStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status }) => {
      const { data } = await api.patch(`/stores/${id}/status`, { status });
      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["stores", "list"] });
      queryClient.invalidateQueries({ queryKey: ["stores", "detail", variables.id] });
    },
  });
}

export function useResendStoreInvite() {
  return useMutation({
    mutationFn: async (storeId) => {
      const { data } = await api.post(`/stores/${storeId}/resend-invite`);
      return data;
    },
  });
}
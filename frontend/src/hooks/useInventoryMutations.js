import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/axios";

export function useOpeningStock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ productId, ...payload }) => {
      const { data } = await api.post("/inventory/opening-stock", { productId, ...payload });
      return data;
    },
    onSuccess: (_data, variables) => {
      // Product's currentStock changed — invalidate its list/detail plus
      // every inventory view (history, low-stock, this product's own history).
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
  });
}

export function useStockAdjustment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ productId, ...payload }) => {
      const { data } = await api.post("/inventory/adjustment", { productId, ...payload });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
  });
}
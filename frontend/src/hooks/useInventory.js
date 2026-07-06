import { useQuery } from "@tanstack/react-query";
import api from "../lib/axios";

export function useInventoryHistory(params) {
  return useQuery({
    queryKey: ["inventory", "history", params],
    queryFn: async () => {
      const { data } = await api.get("/inventory", { params });
      return data;
    },
    placeholderData: (prev) => prev,
  });
}

export function useLowStockProducts(params) {
  return useQuery({
    queryKey: ["inventory", "low-stock", params],
    queryFn: async () => {
      const { data } = await api.get("/inventory/low-stock", { params });
      return data;
    },
    placeholderData: (prev) => prev,
  });
}

export function useProductInventoryHistory(productId, params) {
  return useQuery({
    queryKey: ["inventory", "product-history", productId, params],
    queryFn: async () => {
      const { data } = await api.get(`/inventory/product/${productId}`, { params });
      return data;
    },
    enabled: !!productId,
    placeholderData: (prev) => prev,
  });
}
import { useQuery } from "@tanstack/react-query";
import api from "../lib/axios";

export function useSales(params) {
  return useQuery({
    queryKey: ["sales", "list", params],
    queryFn: async () => {
      const { data } = await api.get("/sale", { params });
      return data;
    },
    placeholderData: (prev) => prev,
  });
}

export function useSale(id) {
  return useQuery({
    queryKey: ["sales", "detail", id],
    queryFn: async () => {
      const { data } = await api.get(`/sale/${id}`);
      return data.sale;
    },
    enabled: !!id,
  });
}
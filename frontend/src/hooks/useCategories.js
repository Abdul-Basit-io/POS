import { useQuery } from "@tanstack/react-query";
import api from "../lib/axios";

export function useCategories(params) {
  return useQuery({
    queryKey: ["categories", "list", params],
    queryFn: async () => {
      const { data } = await api.get("/category", { params });
      return data;
    },
    placeholderData: (prev) => prev,
  });
}

export function useCategory(id) {
  return useQuery({
    queryKey: ["categories", "detail", id],
    queryFn: async () => {
      const { data } = await api.get(`/category/${id}`);
      return data.category;
    },
    enabled: !!id,
  });
}
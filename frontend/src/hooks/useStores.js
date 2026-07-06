import { useQuery } from "@tanstack/react-query";
import api from "../lib/axios";

export function useStores(params) {
  return useQuery({
    queryKey: ["stores", "list", params],
    queryFn: async () => {
      const { data } = await api.get("/stores", { params });
      return data;
    },
    placeholderData: (prev) => prev,
  });
}

export function useStore(id) {
  return useQuery({
    queryKey: ["stores", "detail", id],
    queryFn: async () => {
      const { data } = await api.get(`/stores/${id}`);
      return data.store;
    },
    enabled: !!id,
  });
}
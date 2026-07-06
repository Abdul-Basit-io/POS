import { useQuery } from "@tanstack/react-query";
import api from "../lib/axios";
import { useAuth } from "./useAuth";

// Lightweight dropdown-list version — active categories only, no pagination.
// For admin, requires a storeId to be selected first (categories are scoped
// per-store, and assertCategoryBelongsToStore on the backend would reject a
// category that doesn't belong to whatever store the product is being
// created for).
export function useCategoriesList(storeId) {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  return useQuery({
    queryKey: ["categories", "dropdown-list", isAdmin ? storeId : "own-store"],
    queryFn: async () => {
      const params = { limit: 100, status: "active", sortBy: "name", sortOrder: "asc" };
      if (isAdmin && storeId) params.store = storeId;

      const { data } = await api.get("/category", { params });
      return data.categories;
    },
    enabled: isAdmin ? !!storeId : true,
  });
}
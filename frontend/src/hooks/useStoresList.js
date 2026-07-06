import { useQuery } from "@tanstack/react-query";
import api from "../lib/axios";
import { useAuth } from "./useAuth";

// Powers the admin-only store filter dropdown on the dashboard.
// Only fires for admins — store_owner hits a 403 on this endpoint by design.
export function useStoresList() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["stores", "dropdown-list"],
    queryFn: async () => {
      const { data } = await api.get("/stores", {
        params: { limit: 100, sortBy: "name", sortOrder: "asc" },
      });
      return data.stores;
    },
    enabled: user?.role === "admin",
  });
}
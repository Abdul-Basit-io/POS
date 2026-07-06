import { useQuery } from "@tanstack/react-query";
import api from "../lib/axios";

export function useDashboard(filters) {
  return useQuery({
    queryKey: ["dashboard", filters],
    queryFn: async () => {
      const params = {};

      // Custom date range always wins over the preset filter — matches
      // the backend's getDateRange() precedence exactly.
      if (filters.startDate && filters.endDate) {
        params.startDate = filters.startDate;
        params.endDate = filters.endDate;
      } else if (filters.filter) {
        params.filter = filters.filter;
      }

      if (filters.store) {
        params.store = filters.store;
      }

      const { data } = await api.get("/dashboard", { params });
      return data;
    },
    placeholderData: (previousData) => previousData, // avoids a full-page flash when switching filters
  });
}
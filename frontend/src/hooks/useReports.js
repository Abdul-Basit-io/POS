import { useQuery } from "@tanstack/react-query";
import api from "../lib/axios";

export function useReports(reportType, params) {
  return useQuery({
    queryKey: ["reports", reportType, params],
    queryFn: async () => {
      const { data } = await api.get(`/reports/${reportType}`, { params });
      return data;
    },
    enabled: !!reportType,
    placeholderData: (previousData) => previousData,
  });
}

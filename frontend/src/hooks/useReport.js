import { useQuery } from "@tanstack/react-query";
import api from "../lib/axios";
import { getReportConfig } from "../config/reportsConfig";

export function useReport(reportKey, params) {
  const config = getReportConfig(reportKey);

  return useQuery({
    queryKey: ["reports", reportKey, params],
    queryFn: async () => {
      const { data } = await api.get(config.endpoint, { params });
      return data;
    },
    enabled: !!config,
    placeholderData: (prev) => prev,
  });
}
import { useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../lib/axios";

export function useSessions() {
  return useQuery({
    queryKey: ["auth", "sessions"],
    queryFn: async () => {
      const { data } = await api.get("/auth/sessions");
      return data.sessions;
    },
  });
}

// Exported separately so the profile dropdown / sessions page can force
// a refetch right after logging out from another device, without needing
// a full page reload.
export function useInvalidateSessions() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["auth", "sessions"] });
}
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/axios";

const KEY = ["notifications"];
const UNREAD_KEY = ["notifications", "unread-count"];

export function useNotifications({ page = 1, limit = 10, search = "" } = {}) {
  return useQuery({
    queryKey: [...KEY, { page, limit, search }],
    queryFn: async () => {
      const { data } = await api.get("/notifications", { params: { page, limit, search } });
      return data;
    },
    placeholderData: (prev) => prev,
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: UNREAD_KEY,
    queryFn: async () => {
      const { data } = await api.get("/notifications/unread-count");
      return data.unread;
    },
  });
}

export function useMarkAsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const { data } = await api.patch(`/notifications/${id}/read`);
      return data.notification;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }), // catches both list + unread-count, KEY is their shared prefix
  });
}

export function useMarkAllAsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.patch("/notifications/read-all"),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.delete(`/notifications/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
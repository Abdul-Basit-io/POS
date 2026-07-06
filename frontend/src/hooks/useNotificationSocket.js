import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./useAuth";
import { connectSocket } from "../lib/socket";

export function useNotificationSocket() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user) return;
    const socket = connectSocket();

    const refreshAll = () => queryClient.invalidateQueries({ queryKey: ["notifications"] });

    const handleNew = () => {
      queryClient.setQueryData(["notifications", "unread-count"], (old) => (old || 0) + 1);
      refreshAll();
    };
    const handleReadAll = () => {
      queryClient.setQueryData(["notifications", "unread-count"], 0);
      refreshAll();
    };

    socket.on("notification:new", handleNew);
    socket.on("notification:read", refreshAll);
    socket.on("notification:read-all", handleReadAll);

    return () => {
      socket.off("notification:new", handleNew);
      socket.off("notification:read", refreshAll);
      socket.off("notification:read-all", handleReadAll);
    };
  }, [user, queryClient]);
}
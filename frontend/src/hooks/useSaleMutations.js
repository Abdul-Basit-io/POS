import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/axios";

export function useCreateSale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => {
      const { data } = await api.post("/sale", payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      // Every sale moves stock — products list/detail must reflect the new
      // currentStock right away, same reasoning as Inventory's mutations.
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

// Only `notes` is ever patchable post-creation — items/prices are immutable
// server-side (enforced by sale.model.js's pre-save/pre-update hooks).
export function useUpdateSaleNotes() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, notes }) => {
      const { data } = await api.patch(`/sale/${id}/notes`, { notes });
      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["sales", "list"] });
      queryClient.invalidateQueries({ queryKey: ["sales", "detail", variables.id] });
    },
  });
}

// Updates paymentStatus/amountPaid (e.g. partial -> paid as a customer pays
// off their balance). Does not touch items, stock, or sale.status — those
// stay handled by createSale/cancelSale respectively.
export function useUpdateSalePayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, paymentStatus, amountPaid }) => {
      const { data } = await api.patch(`/sale/${id}/payment`, { paymentStatus, amountPaid });
      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["sales", "list"] });
      queryClient.invalidateQueries({ queryKey: ["sales", "detail", variables.id] });
    },
  });
}

// Sales are never deleted — cancel flips status and restores stock
// server-side, so this invalidates products too.
export function useCancelSale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const { data } = await api.patch(`/sale/${id}/cancel`);
      return data;
    },
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ["sales", "list"] });
      queryClient.invalidateQueries({ queryKey: ["sales", "detail", id] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}
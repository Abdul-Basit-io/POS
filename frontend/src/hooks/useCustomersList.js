import { useQuery } from "@tanstack/react-query";
import api from "../lib/axios";

// Lightweight, unpaginated list for use in <Select> dropdowns — same pattern
// as useStoresList / useCategoriesList (flat array, not the full paginated
// {customers, totalCustomers, ...} shape that useCustomers() for the list
// page presumably returns).
//
// ASSUMPTION: hits GET /customer with a high limit and reads `data.customers`.
// If your customer.controller.js names the response field differently, or
// you already have a dedicated "list" endpoint/hook for customers, just swap
// the line inside queryFn — everything that calls useCustomersList() only
// cares that it resolves to a flat array of { _id, name, phone }.
export function useCustomersList(storeId, options = {}) {
  return useQuery({
    queryKey: ["customers", "list", storeId],
    queryFn: async () => {
      const { data } = await api.get("/customer", {
        params: { store: storeId, limit: 1000 },
      });
      return data.customers;
    },
    ...options,
  });
}
import { useQuery } from "@tanstack/react-query";
import api from "../lib/axios";

export function useCustomers(params) {
  return useQuery({
    queryKey: ["customers", "list", params],
    queryFn: async () => {
      const { data } = await api.get("/customer", { params });
      return data;
    },
    placeholderData: (prev) => prev,
  });
}

export function useCustomer(id) {
  return useQuery({
    queryKey: ["customers", "detail", id],
    queryFn: async () => {
      const { data } = await api.get(`/customer/${id}`);
      return data.customer;
    },
    enabled: !!id,
  });
}

// Lightweight typeahead lookup backing GET /customer/search — built for the
// future Sale screen (add-customer-to-sale flow). Not wired into any page
// yet since the Sale module doesn't exist. At least one of phone/name/email
// is required, matching the backend's own validation.
export function useCustomerSearch(params) {
  return useQuery({
    queryKey: ["customers", "search", params],
    queryFn: async () => {
      const { data } = await api.get("/customer/search", { params });
      return data.customers;
    },
    enabled: !!(params?.phone || params?.name || params?.email),
  });
}
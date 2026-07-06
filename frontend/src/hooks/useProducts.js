import { useQuery } from "@tanstack/react-query";
import api from "../lib/axios";

export function useProducts(params) {
    return useQuery({
        queryKey: ["products", "list", params],
        queryFn: async () => {
            const { data } = await api.get("/product", { params });
            return data;
        },
        placeholderData: (prev) => prev,
    });
}

export function useProduct(id) {
    return useQuery({
        queryKey: ["products", "detail", id],
        queryFn: async () => {
            const { data } = await api.get(`/product/${id}`);
            return data.product;
        },
        enabled: !!id,
    });
}
import { useEffect, useRef, useState } from "react";
import { useProducts } from "../../hooks/useProducts";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { Input } from "@/components/ui/input";
import { Search, Package } from "lucide-react";
import { formatCurrency } from "../../lib/formatters";

// Type-ahead product search for building a sale's cart. Deliberately built
// with a plain absolutely-positioned list rather than a shadcn Command/
// Combobox, since that primitive wasn't confirmed to be installed — swap
// this out if you do have one set up.
export function ProductPicker({ storeId, disabled, onSelect }) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const debouncedSearch = useDebouncedValue(search, 300);

  // Only active products are sellable. `store` is omitted for store_owner —
  // attachStoreScope + resolveStoreScope handle that server-side; it's only
  // passed here for the admin flow, once they've picked a store.
  const { data, isFetching } = useProducts({
    search: debouncedSearch || undefined,
    status: "active",
    store: storeId || undefined,
    limit: 8,
  });

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (product) => {
    onSelect(product);
    setSearch("");
    setOpen(false);
  };

  const products = data?.products || [];

  return (
    <div className="relative" ref={containerRef}>
      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={disabled ? "Select a store first" : "Search products by name or SKU..."}
          className="pl-8"
          value={search}
          disabled={disabled}
          onChange={(e) => {
            setSearch(e.target.value);
            setOpen(true);
          }}
          onFocus={() => !disabled && setOpen(true)}
        />
      </div>

      {open && !disabled && (
        <div className="absolute z-10 mt-1 max-h-72 w-full overflow-y-auto rounded-md border bg-popover shadow-md">
          {isFetching ? (
            <p className="p-3 text-sm text-muted-foreground">Searching...</p>
          ) : products.length ? (
            products.map((product) => {
              const outOfStock = product.currentStock < 1;
              return (
                <button
                  type="button"
                  key={product._id}
                  onClick={() => handleSelect(product)}
                  disabled={outOfStock}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{product.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {product.sku} · {outOfStock ? "Out of stock" : `${product.currentStock} in stock`}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-medium">{formatCurrency(product.salePrice)}</span>
                </button>
              );
            })
          ) : (
            <p className="p-3 text-sm text-muted-foreground">
              {search ? "No matching products." : "Type to search products."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
// Mirrors each report's actual capabilities from reports.service.js exactly:
// - hasDateFilter: false for Inventory/Low Stock (current-state snapshots, no history)
// - hasSearch: only reports whose validation schema extends `withSearch`
// - fixedResults: Payment (5 rows), Top Products/Top Customers (fixed top 20) — no real pagination
// - sortOptions: matches each report's buildSortStage's allowed fields exactly
// - adminOnly: Store Report only

const currency = "currency";
const number = "number";
const date = "date";
const text = "text";
const array = "array";
const badge = "badge";

export const REPORTS_CONFIG = [
  {
    key: "sales",
    label: "Sales Report",
    endpoint: "/reports/sales",
    hasDateFilter: true,
    hasSearch: true,
    fixedResults: false,
    adminOnly: false,
    sortOptions: [
      { value: "createdAt", label: "Date" },
      { value: "grandTotal", label: "Grand Total" },
      { value: "invoiceNumber", label: "Invoice Number" },
    ],
    columns: [
      { key: "invoiceNumber", label: "Invoice #", type: text },
      { key: "customerName", label: "Customer", type: text },
      { key: "customerPhone", label: "Phone", type: text },
      { key: "itemsSold", label: "Items Sold", type: array },
      { key: "quantity", label: "Qty", type: number },
      { key: "subtotal", label: "Subtotal", type: currency },
      { key: "discount", label: "Discount", type: currency },
      { key: "tax", label: "Tax", type: currency },
      { key: "grandTotal", label: "Grand Total", type: currency },
      { key: "paymentMethod", label: "Payment Method", type: badge },
      { key: "paymentStatus", label: "Payment Status", type: badge },
      { key: "cashierName", label: "Cashier", type: text },
      { key: "createdAt", label: "Date", type: date },
    ],
  },
  {
    key: "products",
    label: "Product Sales Report",
    endpoint: "/reports/products",
    hasDateFilter: true,
    hasSearch: true,
    fixedResults: false,
    adminOnly: false,
    sortOptions: [
      { value: "revenue", label: "Revenue" },
      { value: "quantitySold", label: "Quantity Sold" },
      { value: "currentStock", label: "Current Stock" },
      { value: "productName", label: "Product Name" },
    ],
    columns: [
      { key: "productName", label: "Product", type: text },
      { key: "sku", label: "SKU", type: text },
      { key: "category", label: "Category", type: text },
      { key: "quantitySold", label: "Qty Sold", type: number },
      { key: "revenue", label: "Revenue", type: currency },
      { key: "averageSellingPrice", label: "Avg. Price", type: currency },
      { key: "currentStock", label: "Current Stock", type: number },
    ],
  },
  {
    key: "categories",
    label: "Category Sales Report",
    endpoint: "/reports/categories",
    hasDateFilter: true,
    hasSearch: true,
    fixedResults: false,
    adminOnly: false,
    sortOptions: [
      { value: "revenue", label: "Revenue" },
      { value: "totalQuantity", label: "Total Quantity" },
      { value: "categoryName", label: "Category Name" },
    ],
    columns: [
      { key: "categoryName", label: "Category", type: text },
      { key: "productsSold", label: "Products Sold", type: number },
      { key: "revenue", label: "Revenue", type: currency },
      { key: "totalQuantity", label: "Total Quantity", type: number },
    ],
  },
  {
    key: "customers",
    label: "Customer Report",
    endpoint: "/reports/customers",
    hasDateFilter: true,
    hasSearch: true,
    fixedResults: false,
    adminOnly: false,
    sortOptions: [
      { value: "totalPurchases", label: "Total Purchases" },
      { value: "totalOrders", label: "Total Orders" },
      { value: "lastPurchaseDate", label: "Last Purchase" },
      { value: "customerName", label: "Customer Name" },
    ],
    columns: [
      { key: "customerName", label: "Customer", type: text },
      { key: "phone", label: "Phone", type: text },
      { key: "totalPurchases", label: "Total Purchases", type: currency },
      { key: "totalOrders", label: "Total Orders", type: number },
      { key: "averageOrderValue", label: "Avg. Order Value", type: currency },
      { key: "lastPurchaseDate", label: "Last Purchase", type: date },
    ],
  },
  {
    key: "inventory",
    label: "Inventory Report",
    endpoint: "/reports/inventory",
    hasDateFilter: false,
    hasSearch: true,
    fixedResults: false,
    adminOnly: false,
    sortOptions: [
      { value: "productName", label: "Product Name" },
      { value: "currentStock", label: "Current Stock" },
      { value: "inventoryValue", label: "Inventory Value" },
      { value: "sellingValue", label: "Selling Value" },
    ],
    columns: [
      { key: "productName", label: "Product", type: text },
      { key: "currentStock", label: "Current Stock", type: number },
      { key: "minimumStock", label: "Minimum Stock", type: number },
      { key: "status", label: "Status", type: badge },
      { key: "inventoryValue", label: "Inventory Value", type: currency },
      { key: "purchaseValue", label: "Purchase Value", type: currency },
      { key: "sellingValue", label: "Selling Value", type: currency },
    ],
  },
  {
    key: "low-stock",
    label: "Low Stock Report",
    endpoint: "/reports/low-stock",
    hasDateFilter: false,
    hasSearch: true,
    fixedResults: false,
    adminOnly: false,
    sortOptions: [
      { value: "currentStock", label: "Current Stock" },
      { value: "productName", label: "Product Name" },
    ],
    columns: [
      { key: "productName", label: "Product", type: text },
      { key: "currentStock", label: "Current Stock", type: number },
      { key: "minimumStock", label: "Minimum Stock", type: number },
      { key: "status", label: "Status", type: badge },
      { key: "inventoryValue", label: "Inventory Value", type: currency },
      { key: "purchaseValue", label: "Purchase Value", type: currency },
      { key: "sellingValue", label: "Selling Value", type: currency },
    ],
  },
  {
    key: "daily-sales",
    label: "Daily Sales Report",
    endpoint: "/reports/daily-sales",
    hasDateFilter: true,
    hasSearch: false,
    fixedResults: false,
    adminOnly: false,
    sortOptions: [
      { value: "date", label: "Date" },
      { value: "revenue", label: "Revenue" },
      { value: "salesCount", label: "Sales Count" },
    ],
    columns: [
      { key: "date", label: "Date", type: text },
      { key: "revenue", label: "Revenue", type: currency },
      { key: "salesCount", label: "Sales Count", type: number },
    ],
  },
  {
    key: "monthly-sales",
    label: "Monthly Sales Report",
    endpoint: "/reports/monthly-sales",
    hasDateFilter: true,
    hasSearch: false,
    fixedResults: false,
    adminOnly: false,
    sortOptions: [
      { value: "month", label: "Month" },
      { value: "revenue", label: "Revenue" },
      { value: "salesCount", label: "Sales Count" },
    ],
    columns: [
      { key: "month", label: "Month", type: text },
      { key: "revenue", label: "Revenue", type: currency },
      { key: "salesCount", label: "Sales Count", type: number },
    ],
  },
  {
    key: "yearly-sales",
    label: "Yearly Sales Report",
    endpoint: "/reports/yearly-sales",
    hasDateFilter: true,
    hasSearch: false,
    fixedResults: false,
    adminOnly: false,
    sortOptions: [
      { value: "year", label: "Year" },
      { value: "revenue", label: "Revenue" },
      { value: "salesCount", label: "Sales Count" },
    ],
    columns: [
      { key: "year", label: "Year", type: text },
      { key: "revenue", label: "Revenue", type: currency },
      { key: "salesCount", label: "Sales Count", type: number },
    ],
  },
  {
    key: "payments",
    label: "Payment Report",
    endpoint: "/reports/payments",
    hasDateFilter: true,
    hasSearch: false,
    fixedResults: true, // always exactly 5 rows, one per payment method
    adminOnly: false,
    sortOptions: [
      { value: "revenue", label: "Revenue" },
      { value: "transactionCount", label: "Transaction Count" },
    ],
    columns: [
      { key: "paymentMethod", label: "Payment Method", type: badge },
      { key: "transactionCount", label: "Transactions", type: number },
      { key: "revenue", label: "Revenue", type: currency },
    ],
  },
  {
    key: "top-products",
    label: "Top Selling Products",
    endpoint: "/reports/top-products",
    hasDateFilter: true,
    hasSearch: false,
    fixedResults: true, // fixed top 20
    adminOnly: false,
    sortOptions: [
      { value: "quantitySold", label: "Quantity Sold" },
      { value: "revenue", label: "Revenue" },
    ],
    columns: [
      { key: "productName", label: "Product", type: text },
      { key: "sku", label: "SKU", type: text },
      { key: "quantitySold", label: "Qty Sold", type: number },
      { key: "revenue", label: "Revenue", type: currency },
    ],
  },
  {
    key: "top-customers",
    label: "Top Customers",
    endpoint: "/reports/top-customers",
    hasDateFilter: true,
    hasSearch: false,
    fixedResults: true, // fixed top 20, always sorted by spending
    adminOnly: false,
    sortOptions: [],
    columns: [
      { key: "customerName", label: "Customer", type: text },
      { key: "phone", label: "Phone", type: text },
      { key: "totalSpending", label: "Total Spending", type: currency },
      { key: "totalOrders", label: "Total Orders", type: number },
    ],
  },
  {
    key: "stores",
    label: "Store Report",
    endpoint: "/reports/stores",
    hasDateFilter: true,
    hasSearch: true,
    fixedResults: false,
    adminOnly: true,
    sortOptions: [
      { value: "revenue", label: "Revenue" },
      { value: "productsCount", label: "Products" },
      { value: "customersCount", label: "Customers" },
      { value: "salesCount", label: "Sales" },
      { value: "storeName", label: "Store Name" },
    ],
    columns: [
      { key: "storeName", label: "Store", type: text },
      { key: "productsCount", label: "Products", type: number },
      { key: "customersCount", label: "Customers", type: number },
      { key: "salesCount", label: "Sales", type: number },
      { key: "revenue", label: "Revenue", type: currency },
      { key: "ownerName", label: "Owner", type: text },
      { key: "ownerEmail", label: "Owner Email", type: text },
    ],
  },
];

export function getReportConfig(key) {
  return REPORTS_CONFIG.find((r) => r.key === key);
}

export function getReportsForRole(role) {
  return REPORTS_CONFIG.filter((r) => !r.adminOnly || role === "admin");
}
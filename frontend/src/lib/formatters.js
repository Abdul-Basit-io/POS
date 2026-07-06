// Defaulting to PKR since assumed the store operates in Pakistan — change
// this one constant if that's wrong, everything else reads from here.
const CURRENCY = "PKR";

export function formatCurrency(amount) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(value || 0);
}

export function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString(undefined, {
    dateStyle: "medium",
  });
}

export function formatDateTime(dateString) {
  return new Date(dateString).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// Converts a plain JS Date (from the calendar picker) into the full ISO
// datetime string the backend's z.string().datetime() expects.
export function toISODateTime(date, endOfDay = false) {
  const d = new Date(date);
  if (endOfDay) {
    d.setHours(23, 59, 59, 999);
  } else {
    d.setHours(0, 0, 0, 0);
  }
  return d.toISOString();
}

// Returns both the absolute margin and percentage — used on the Product
// detail page. Guards against division by zero if purchasePrice is 0.
export function calculateMargin(purchasePrice, salePrice) {
  const margin = salePrice - purchasePrice;
  const marginPercent = purchasePrice > 0 ? (margin / purchasePrice) * 100 : 0;
  return { margin, marginPercent };
}

const BADGE_VARIANTS = {
  active: "default",
  completed: "default",
  paid: "default",
  inactive: "secondary",
  partial: "secondary",
  pending: "secondary",
  unpaid: "destructive",
  cancelled: "destructive",
};

export function getBadgeVariant(value) {
  return BADGE_VARIANTS[String(value).toLowerCase()] || "outline";
}

export function renderCellValue(value, type) {
  if (value === null || value === undefined || value === "") return "—";
  switch (type) {
    case "currency":
      return formatCurrency(value);
    case "number":
      return formatNumber(value);
    case "date":
      return formatDate(value);
    case "array":
      return Array.isArray(value) ? value.join(", ") : value;
    default:
      return value;
  }
}
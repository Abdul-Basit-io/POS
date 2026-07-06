import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DollarSign,
  ShoppingCart,
  Package,
  AlertTriangle,
  XCircle,
  Users,
  Tag,
  TrendingUp,
} from "lucide-react";
import { formatCurrency, formatNumber } from "../../lib/formatters";

const CARD_CONFIG = [
  { key: "todayRevenue", label: "Today's Revenue", icon: DollarSign, format: formatCurrency },
  { key: "thisMonthRevenue", label: "This Month", icon: TrendingUp, format: formatCurrency },
  { key: "totalRevenue", label: "Total Revenue", icon: DollarSign, format: formatCurrency },
  { key: "todaySalesCount", label: "Today's Sales", icon: ShoppingCart, format: formatNumber },
  { key: "totalProducts", label: "Total Products", icon: Package, format: formatNumber },
  { key: "lowStockProducts", label: "Low Stock", icon: AlertTriangle, format: formatNumber, warn: true },
  { key: "outOfStockProducts", label: "Out of Stock", icon: XCircle, format: formatNumber, danger: true },
  { key: "totalCustomers", label: "Total Customers", icon: Users, format: formatNumber },
  { key: "totalCategories", label: "Categories", icon: Tag, format: formatNumber },
];

export function SummaryCardsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {Array.from({ length: 9 }).map((_, i) => (
        <Card key={i}>
          <CardHeader className="pb-2">
            <Skeleton className="h-4 w-24" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-7 w-16" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function SummaryCards({ summary }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {CARD_CONFIG.map(({ key, label, icon: Icon, format, warn, danger }) => (
        <Card key={key}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
            <Icon
              className={`h-4 w-4 ${
                danger ? "text-destructive" : warn ? "text-amber-500" : "text-muted-foreground"
              }`}
            />
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                danger && summary[key] > 0
                  ? "text-destructive"
                  : warn && summary[key] > 0
                  ? "text-amber-600"
                  : ""
              }`}
            >
              {format(summary[key])}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
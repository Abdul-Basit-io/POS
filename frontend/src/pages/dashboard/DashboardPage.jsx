import { useState } from "react";
import { useDashboard } from "../../hooks/useDashboard";
import { DashboardFilters } from "../../components/dashboard/DashboardFilters";
import { SummaryCards, SummaryCardsSkeleton } from "../../components/dashboard/SummaryCards";
import { RevenueChart, RevenueChartSkeleton } from "../../components/dashboard/RevenueChart";
import { CategorySalesChart, CategorySalesChartSkeleton } from "../../components/dashboard/CategorySalesChart";
import { PaymentBreakdown } from "../../components/dashboard/PaymentBreakdown";
import { RecentSalesTable } from "../../components/dashboard/RecentSalesTable";
import { LowStockTable } from "../../components/dashboard/LowStockTable";
import { TopSellingProducts } from "../../components/dashboard/TopSellingProducts";
import { StoreAnalytics } from "../../components/dashboard/StoreAnalytics";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardPage() {
  const [filters, setFilters] = useState({
    filter: "last30days",
    startDate: undefined,
    endDate: undefined,
    store: undefined,
  });

  const { data, isLoading, isError, isFetching } = useDashboard(filters);

  if (isError) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 text-center">
        <p className="text-sm font-medium">Something went wrong while loading the dashboard.</p>
        <p className="text-sm text-muted-foreground">Please try refreshing the page.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Overview of your store's performance
        </p>
      </div>

      <DashboardFilters filters={filters} onChange={setFilters} />

      {isLoading ? (
        <div className="space-y-6">
          <SummaryCardsSkeleton />
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <RevenueChartSkeleton />
            </div>
            <CategorySalesChartSkeleton />
          </div>
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <div className={`space-y-6 transition-opacity ${isFetching ? "opacity-60" : "opacity-100"}`}>
          <SummaryCards summary={data.summary} />

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <RevenueChart monthlySales={data.monthlySales} todaySales={data.todaySales} />
            </div>
            <CategorySalesChart categorySales={data.categorySales} />
          </div>

          <PaymentBreakdown paymentMethods={data.paymentMethods} paymentStatus={data.paymentStatus} />

          {data.storeAnalytics && <StoreAnalytics storeAnalytics={data.storeAnalytics} />}

          <div className="grid gap-4 lg:grid-cols-2">
            <TopSellingProducts topSellingProducts={data.topSellingProducts} />
            <LowStockTable lowStock={data.lowStock} />
          </div>

          <RecentSalesTable recentSales={data.recentSales} />
        </div>
      )}
    </div>
  );
}
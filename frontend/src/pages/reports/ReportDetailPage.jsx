import { useState } from "react";
import { useParams, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useReport } from "../../hooks/useReport";
import { getReportConfig } from "../../config/reportsConfig";
import { ReportFilters } from "../../components/reports/ReportFilters";
import { ReportTable } from "../../components/reports/ReportTable";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";

export default function ReportDetailPage() {
  const { key } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const config = getReportConfig(key);

  const [filters, setFilters] = useState({ page: 1, limit: 15 });

  if (!config) return <Navigate to="/reports" replace />;
  if (config.adminOnly && user?.role !== "admin") return <Navigate to="/unauthorized" replace />;

  const queryParams = {
    ...filters,
    page: config.fixedResults ? undefined : filters.page,
    limit: config.fixedResults ? undefined : filters.limit,
  };

  const { data, isLoading, isError, isFetching } = useReport(key, queryParams);

  const handleFilterChange = (newFilters) => {
    setFilters({ ...newFilters, page: 1 }); // any filter change resets to page 1
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/reports")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-bold tracking-tight">{config.label}</h1>
      </div>

      <ReportFilters config={config} filters={filters} onChange={handleFilterChange} exportParams={queryParams} />

      <Card>
        <CardContent className="p-0">
          {isError ? (
            <p className="p-12 text-center text-sm text-muted-foreground">
              Failed to load this report. Please try again.
            </p>
          ) : (
            <ReportTable
              columns={config.columns}
              rows={data?.data || []}
              isLoading={isLoading}
              isFetching={isFetching}
            />
          )}
        </CardContent>
      </Card>

      {!config.fixedResults && data?.pagination && data.pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {data.pagination.currentPage} of {data.pagination.totalPages} — {data.pagination.totalRecords} records total
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={filters.page <= 1}
              onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={filters.page >= data.pagination.totalPages}
              onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {config.fixedResults && data?.pagination && (
        <p className="text-sm text-muted-foreground">
          Showing {data.data?.length || 0} of {data.pagination.totalRecords} total — this report always shows a fixed top set, not paginated.
        </p>
      )}
    </div>
  );
}
import { useState } from "react";
import toast from "react-hot-toast";
import { Search, Download, FileSpreadsheet } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DATE_FILTER_OPTIONS } from "../../config/dashboardFilters";
import { useStoresList } from "../../hooks/useStoresList";
import { useAuth } from "../../hooks/useAuth";
import { downloadReport } from "../../lib/reportExport";

// Reports differ from the Dashboard's date filter in one key way: "no
// filter selected" means "all time" here, not a defaulted 30-day window —
// so this includes an explicit "All Time" option and starts there.
const REPORT_DATE_OPTIONS = [{ value: "all", label: "All Time" }, ...DATE_FILTER_OPTIONS];

export function ReportFilters({ config, filters, onChange, exportParams }) {
  const { user } = useAuth();
  const { data: stores } = useStoresList();
  const [exportingFormat, setExportingFormat] = useState(null);

  const handleDateChange = (value) => {
    if (value === "all") {
      onChange({ ...filters, filter: undefined, startDate: undefined, endDate: undefined });
    } else {
      onChange({ ...filters, filter: value, startDate: undefined, endDate: undefined });
    }
  };

  const handleExport = async (format) => {
    setExportingFormat(format);
    try {
      await downloadReport(config, exportParams, format);
    } catch (error) {
      toast.error(error.message || "Export failed.");
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      {config.hasSearch && (
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search..."
            className="pl-8"
            value={filters.search || ""}
            onChange={(e) => onChange({ ...filters, search: e.target.value || undefined })}
          />
        </div>
      )}

      {config.hasDateFilter && (
        <Select value={filters.filter || "all"} onValueChange={handleDateChange}>
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {REPORT_DATE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {config.sortOptions.length > 0 && (
        <Select
          value={filters.sortBy || config.sortOptions[0].value}
          onValueChange={(value) => onChange({ ...filters, sortBy: value })}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {config.sortOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                Sort: {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Admin-only cross-store filter — Store Report itself lists every
          store already, so it never needs this control. */}
      {user?.role === "admin" && config.key !== "stores" && (
        <Select
          value={filters.store || "all"}
          onValueChange={(value) => onChange({ ...filters, store: value === "all" ? undefined : value })}
        >
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="All Stores" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Stores</SelectItem>
            {stores?.map((store) => (
              <SelectItem key={store._id} value={store._id}>
                {store.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <div className="ml-auto flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleExport("csv")}
          disabled={exportingFormat !== null}
        >
          <Download className="mr-2 h-4 w-4" />
          {exportingFormat === "csv" ? "Exporting..." : "CSV"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleExport("excel")}
          disabled={exportingFormat !== null}
        >
          <FileSpreadsheet className="mr-2 h-4 w-4" />
          {exportingFormat === "excel" ? "Exporting..." : "Excel"}
        </Button>
      </div>
    </div>
  );
}
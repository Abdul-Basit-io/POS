import { useState } from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { DATE_FILTER_OPTIONS } from "../../config/dashboardFilters";
import { useStoresList } from "../../hooks/useStoresList";
import { useAuth } from "../../hooks/useAuth";
import { toISODateTime, formatDate } from "../../lib/formatters";

export function DashboardFilters({ filters, onChange }) {
  const { user } = useAuth();
  const { data: stores, isLoading: storesLoading } = useStoresList();
  const [range, setRange] = useState({ from: undefined, to: undefined });

  const isCustom = !filters.filter && filters.startDate && filters.endDate;

  const handlePresetChange = (value) => {
    if (value === "custom") {
      // Don't apply yet — wait for the user to actually pick both dates
      onChange({ ...filters, filter: undefined, startDate: undefined, endDate: undefined });
      return;
    }
    onChange({ ...filters, filter: value, startDate: undefined, endDate: undefined });
  };

  const handleRangeSelect = (selectedRange) => {
    setRange(selectedRange || {});
    if (selectedRange?.from && selectedRange?.to) {
      onChange({
        ...filters,
        filter: undefined,
        startDate: toISODateTime(selectedRange.from, false),
        endDate: toISODateTime(selectedRange.to, true),
      });
    }
  };

  const handleStoreChange = (value) => {
    onChange({ ...filters, store: value === "all" ? undefined : value });
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={isCustom ? "custom" : filters.filter || "last30days"}
          onValueChange={handlePresetChange}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Select range" />
          </SelectTrigger>
          <SelectContent>
            {DATE_FILTER_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {(isCustom || (!filters.filter && !filters.startDate)) && (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="gap-2">
                <CalendarIcon className="h-4 w-4" />
                {range.from && range.to
                  ? `${formatDate(range.from)} - ${formatDate(range.to)}`
                  : "Pick dates"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="range"
                selected={range}
                onSelect={handleRangeSelect}
                numberOfMonths={2}
                disabled={{ after: new Date() }}
              />
            </PopoverContent>
          </Popover>
        )}
      </div>

      {/* Store filter — admin only, matches buildStoreMatch's admin-optional-store logic */}
      {user?.role === "admin" && (
        <Select value={filters.store || "all"} onValueChange={handleStoreChange} disabled={storesLoading}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="All Stores" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Stores (SaaS-wide)</SelectItem>
            {stores?.map((store) => (
              <SelectItem key={store._id} value={store._id}>
                {store.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}
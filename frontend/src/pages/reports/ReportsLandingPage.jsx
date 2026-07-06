import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { getReportsForRole } from "../../config/reportsConfig";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FileBarChart, ChevronRight } from "lucide-react";

export default function ReportsLandingPage() {
  const { user } = useAuth();
  const reports = getReportsForRole(user?.role);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
        <p className="text-sm text-muted-foreground">Detailed, exportable reports across your business</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {reports.map((report) => (
          <Link key={report.key} to={`/reports/${report.key}`}>
            <Card className="h-full transition-colors hover:bg-muted/50">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div className="flex items-center gap-2">
                  <FileBarChart className="h-5 w-5 text-muted-foreground" />
                  <CardTitle className="text-base">{report.label}</CardTitle>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <CardDescription>
                  {report.hasDateFilter ? "Filterable by date range. " : ""}
                  {report.hasSearch ? "Searchable. " : ""}
                  Exportable as CSV or Excel.
                </CardDescription>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
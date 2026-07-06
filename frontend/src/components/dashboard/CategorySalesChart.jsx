import { Pie, PieChart, Cell } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { formatCurrency } from "../../lib/formatters";

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

export function CategorySalesChartSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-32" />
      </CardHeader>
      <CardContent>
        <Skeleton className="mx-auto h-[250px] w-[250px] rounded-full" />
      </CardContent>
    </Card>
  );
}

export function CategorySalesChart({ categorySales }) {
  if (!categorySales || categorySales.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Sales by Category</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-[250px] items-center justify-center text-sm text-muted-foreground">
            No category sales in this range.
          </div>
        </CardContent>
      </Card>
    );
  }

  const chartConfig = categorySales.reduce((acc, c, i) => {
    acc[c.categoryName] = { label: c.categoryName, color: COLORS[i % COLORS.length] };
    return acc;
  }, {});

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sales by Category</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="mx-auto h-[250px]">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent formatter={(v) => formatCurrency(v)} />} />
            <Pie
              data={categorySales}
              dataKey="revenue"
              nameKey="categoryName"
              innerRadius={55}
              outerRadius={90}
            >
              {categorySales.map((entry, index) => (
                <Cell key={entry.categoryName} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
        <ul className="mt-4 space-y-1">
          {categorySales.map((c, i) => (
            <li key={c.categoryName} className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: COLORS[i % COLORS.length] }}
                />
                {c.categoryName}
              </span>
              <span className="font-medium">{formatCurrency(c.revenue)}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
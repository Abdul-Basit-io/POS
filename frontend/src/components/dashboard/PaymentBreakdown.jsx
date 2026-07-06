import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatNumber } from "../../lib/formatters";

const METHOD_LABELS = {
  cash: "Cash",
  card: "Card",
  bank_transfer: "Bank Transfer",
  mobile_wallet: "Mobile Wallet",
  mixed: "Mixed",
};

const STATUS_VARIANT = {
  paid: "default",
  partial: "secondary",
  unpaid: "destructive",
};

export function PaymentBreakdown({ paymentMethods, paymentStatus }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Payment Methods</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {paymentMethods.map((m) => (
            <div key={m.paymentMethod} className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{METHOD_LABELS[m.paymentMethod] || m.paymentMethod}</span>
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground">{formatNumber(m.count)} sales</span>
                <span className="font-medium">{formatCurrency(m.revenue)}</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payment Status</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {Object.entries(paymentStatus).map(([status, data]) => (
            <div key={status} className="flex items-center justify-between text-sm">
              <Badge variant={STATUS_VARIANT[status] || "outline"} className="capitalize">
                {status}
              </Badge>
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground">{formatNumber(data.count)} sales</span>
                <span className="font-medium">{formatCurrency(data.revenue)}</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
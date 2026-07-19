import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DashboardStats } from "@/types/database";
import { Home, CheckCircle2, AlertCircle } from "lucide-react";

const items = [
  {
    key: "total" as const,
    label: "Total familias",
    icon: Home,
    className: "text-slate-700",
  },
  {
    key: "alDia" as const,
    label: "Al día",
    icon: CheckCircle2,
    className: "text-emerald-700",
  },
  {
    key: "pendiente" as const,
    label: "Pendientes",
    icon: AlertCircle,
    className: "text-red-700",
  },
];

export function DashboardStatsCards({ stats }: { stats: DashboardStats }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {items.map(({ key, label, icon: Icon, className }) => (
        <Card key={key} className="border-border/60 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {label}
            </CardTitle>
            <Icon className={`size-4 ${className}`} />
          </CardHeader>
          <CardContent>
            <p className={`text-3xl font-bold tabular-nums ${className}`}>
              {stats[key]}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

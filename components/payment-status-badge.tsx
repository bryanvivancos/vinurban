import { Badge } from "@/components/ui/badge";
import type { PaymentStatus } from "@/types/database";
import { cn } from "@/lib/utils";

export function PaymentStatusBadge({
  status,
  size = "default",
}: {
  status: PaymentStatus;
  size?: "default" | "lg";
}) {
  const isOk = status === "al_dia";

  return (
    <Badge
      variant="outline"
      className={cn(
        "font-semibold tracking-wide border-0",
        size === "lg" && "px-4 py-2 text-base",
        isOk
          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
          : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200"
      )}
    >
      <span className="mr-1.5" aria-hidden>
        {isOk ? "🟢" : "🔴"}
      </span>
      {isOk ? "AL DÍA" : "PENDIENTE"}
    </Badge>
  );
}

import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardStatsCards } from "@/components/dashboard-stats";
import { DownloadQrsPdfButton } from "@/features/families/download-qrs-pdf-button";
import { FamiliesImportExport } from "@/features/families/families-import-export";
import {
  FamiliesFilters,
  FamiliesTable,
} from "@/features/families/families-table";
import { getDashboardStats, listFamilies } from "@/services/families";
import type { PaymentStatus } from "@/types/database";

type SearchParams = Promise<{
  owner?: string;
  address?: string;
  status?: string;
}>;

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const statusParam = params.status;
  const status: "all" | PaymentStatus =
    statusParam === "al_dia" || statusParam === "pendiente"
      ? statusParam
      : "all";

  const [stats, families] = await Promise.all([
    getDashboardStats(),
    listFamilies({
      ownerQuery: params.owner,
      addressQuery: params.address,
      status,
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Familias</h1>
          <p className="text-sm text-muted-foreground">
            Control de pagos de vigilancia
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FamiliesImportExport families={families} />
          <DownloadQrsPdfButton families={families} />
          <Button
            render={<Link href="/admin/families/new" />}
            className="bg-teal-700 hover:bg-teal-800"
          >
            <Plus className="size-4" />
            Nueva familia
          </Button>
        </div>
      </div>

      <DashboardStatsCards stats={stats} />

      <div className="space-y-4">
        <Suspense fallback={<Skeleton className="h-10 w-full" />}>
          <FamiliesFilters />
        </Suspense>
        <FamiliesTable families={families} />
      </div>
    </div>
  );
}

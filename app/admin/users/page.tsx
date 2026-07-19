import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { UsersFilters, UsersTable } from "@/features/users/users-table";
import { listUsers } from "@/services/users";

type SearchParams = Promise<{ q?: string }>;

export default async function UsersPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const users = await listUsers(params.q);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Usuarios</h1>
          <p className="text-sm text-muted-foreground">
            Administra administradores y vigilantes
          </p>
        </div>
        <Button
          render={<Link href="/admin/users/new" />}
          className="bg-teal-700 hover:bg-teal-800"
        >
          <Plus className="size-4" />
          Nuevo usuario
        </Button>
      </div>

      <Suspense fallback={<Skeleton className="h-10 w-full max-w-md" />}>
        <UsersFilters />
      </Suspense>
      <UsersTable users={users} />
    </div>
  );
}

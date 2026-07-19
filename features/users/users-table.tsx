"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Pencil, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { setUserActive } from "@/services/users";
import type { Profile, UserRole } from "@/types/database";
import { cn } from "@/lib/utils";

const ROLE_LABEL: Record<UserRole, string> = {
  superadmin: "SuperAdmin",
  admin: "Administrador",
  vigilante: "Vigilante",
};

export function UsersFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const debounced = useDebouncedValue(q);

  useEffect(() => {
    const next = new URLSearchParams(params.toString());
    if (debounced.trim()) next.set("q", debounced.trim());
    else next.delete("q");
    const upcoming = next.toString();
    if (upcoming === params.toString()) return;
    router.push(upcoming ? `/admin/users?${upcoming}` : "/admin/users");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  return (
    <div className="relative max-w-md">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        placeholder="Buscar por nombre o usuario…"
        value={q}
        className="pl-9"
        onChange={(e) => setQ(e.target.value)}
      />
    </div>
  );
}

export function UsersTable({ users }: { users: Profile[] }) {
  if (users.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
        <p className="text-lg font-medium">No hay usuarios</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Crea el primer administrador o vigilante.
        </p>
        <Button
          render={<Link href="/admin/users/new" />}
          className="mt-4"
        >
          Nuevo usuario
        </Button>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nombre</TableHead>
            <TableHead>Usuario</TableHead>
            <TableHead>Rol</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id} className={cn(!user.is_active && "opacity-60")}>
              <TableCell className="font-medium">{user.name}</TableCell>
              <TableCell className="text-muted-foreground">
                {user.username ?? "—"}
              </TableCell>
              <TableCell>
                <Badge variant="outline">{ROLE_LABEL[user.role]}</Badge>
              </TableCell>
              <TableCell>
                <Badge
                  variant="outline"
                  className={
                    user.is_active
                      ? "border-0 bg-emerald-100 text-emerald-800"
                      : "border-0 bg-slate-100 text-slate-600"
                  }
                >
                  {user.is_active ? "Activo" : "Desactivado"}
                </Badge>
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-end gap-1">
                  <ToggleActiveButton user={user} />
                  <Button
                    variant="outline"
                    size="sm"
                    render={<Link href={`/admin/users/${user.id}/edit`} />}
                  >
                    <Pencil className="size-3.5" />
                    Editar
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function ToggleActiveButton({ user }: { user: Profile }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          const result = await setUserActive(user.id, !user.is_active);
          if (result.error) {
            toast.error(result.error);
            return;
          }
          toast.success(
            user.is_active ? "Usuario desactivado" : "Usuario activado"
          );
          router.refresh();
        });
      }}
    >
      {user.is_active ? "Desactivar" : "Activar"}
    </Button>
  );
}

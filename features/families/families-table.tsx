"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Pencil, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PaymentStatusBadge } from "@/components/payment-status-badge";
import { DeleteFamilyButton } from "@/features/families/delete-family-button";
import { PaymentDialog } from "@/features/families/payment-dialog";
import { QrDialog } from "@/features/families/qr-dialog";
import { formatPaidUntilShort } from "@/lib/payment-status";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import type { FamilyWithStatus } from "@/types/database";

export function FamiliesFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [owner, setOwner] = useState(params.get("owner") ?? "");
  const [address, setAddress] = useState(params.get("address") ?? "");
  const debouncedOwner = useDebouncedValue(owner);
  const debouncedAddress = useDebouncedValue(address);

  useEffect(() => {
    const next = new URLSearchParams(params.toString());
    if (debouncedOwner.trim()) next.set("owner", debouncedOwner.trim());
    else next.delete("owner");
    if (debouncedAddress.trim()) next.set("address", debouncedAddress.trim());
    else next.delete("address");

    const current = params.toString();
    const upcoming = next.toString();
    if (current === upcoming) return;

    startTransition(() => {
      router.push(upcoming ? `/admin?${upcoming}` : "/admin");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync only when debounced queries change
  }, [debouncedOwner, debouncedAddress]);

  const updateStatus = (value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (!value || value === "all") next.delete("status");
    else next.set("status", value);
    startTransition(() => {
      router.push(next.toString() ? `/admin?${next}` : "/admin");
    });
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por propietario…"
          value={owner}
          className="pl-9"
          onChange={(e) => setOwner(e.target.value)}
        />
      </div>
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por dirección…"
          value={address}
          className="pl-9"
          onChange={(e) => setAddress(e.target.value)}
        />
      </div>
      <Select
        value={params.get("status") ?? "all"}
        onValueChange={updateStatus}
        disabled={pending}
      >
        <SelectTrigger className="w-full sm:w-44">
          <SelectValue placeholder="Estado" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos</SelectItem>
          <SelectItem value="al_dia">Al día</SelectItem>
          <SelectItem value="pendiente">Pendientes</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

export function FamiliesTable({ families }: { families: FamilyWithStatus[] }) {
  if (families.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
        <p className="text-lg font-medium">No hay familias</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Registra la primera familia o ajusta los filtros.
        </p>
        <Button
          render={<Link href="/admin/families/new" />}
          className="mt-4"
        >
          Registrar familia
        </Button>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16">QR</TableHead>
            <TableHead>Propietario</TableHead>
            <TableHead className="min-w-[200px]">Dirección</TableHead>
            <TableHead>Pagado hasta</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {families.map((family) => (
            <TableRow key={family.id}>
              <TableCell>
                <QrDialog family={family} />
              </TableCell>
              <TableCell className="font-medium">{family.owner_name}</TableCell>
              <TableCell className="text-muted-foreground">
                {family.address}
              </TableCell>
              <TableCell className="tabular-nums">
                {formatPaidUntilShort(family.paid_until_date)}
              </TableCell>
              <TableCell>
                <PaymentStatusBadge status={family.status} />
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-end gap-1">
                  <PaymentDialog family={family} />
                  <Button
                    variant="outline"
                    size="sm"
                    render={
                      <Link href={`/admin/families/${family.id}/edit`} />
                    }
                  >
                    <Pencil className="size-3.5" />
                    Editar
                  </Button>
                  <DeleteFamilyButton
                    familyId={family.id}
                    ownerName={family.owner_name}
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

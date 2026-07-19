"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  familySchema,
  type FamilyFormValues,
} from "@/lib/validations/family";
import { createFamily, updateFamily } from "@/services/families";
import type { FamilyWithStatus } from "@/types/database";

type Props = {
  family?: FamilyWithStatus;
};

export function FamilyForm({ family }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isEdit = Boolean(family);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(familySchema),
    defaultValues: {
      owner_name: family?.owner_name ?? "",
      phone: family?.phone ?? "",
      street: family?.street ?? "",
      block: family?.block ?? "",
      lot: family?.lot ?? "",
      stage: family?.stage ?? "",
      notes: family?.notes ?? "",
    },
  });

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result = isEdit
        ? await updateFamily(family!.id, values as FamilyFormValues)
        : await createFamily(values as FamilyFormValues);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success(isEdit ? "Familia actualizada" : "Familia registrada");
      router.push("/admin");
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="owner_name">Nombre del propietario *</Label>
          <Input id="owner_name" {...register("owner_name")} />
          {errors.owner_name && (
            <p className="text-sm text-destructive">
              {errors.owner_name.message as string}
            </p>
          )}
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="phone">Teléfono</Label>
          <Input id="phone" type="tel" {...register("phone")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="street">Calle *</Label>
          <Input id="street" placeholder="La Felicidad" {...register("street")} />
          {errors.street && (
            <p className="text-sm text-destructive">
              {errors.street.message as string}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="block">Manzana *</Label>
          <Input id="block" placeholder="D" {...register("block")} />
          {errors.block && (
            <p className="text-sm text-destructive">
              {errors.block.message as string}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="lot">Lote *</Label>
          <Input id="lot" placeholder="5" {...register("lot")} />
          {errors.lot && (
            <p className="text-sm text-destructive">
              {errors.lot.message as string}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="stage">Etapa *</Label>
          <Input id="stage" placeholder="6" {...register("stage")} />
          {errors.stage && (
            <p className="text-sm text-destructive">
              {errors.stage.message as string}
            </p>
          )}
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="notes">Observaciones</Label>
          <Textarea id="notes" rows={3} {...register("notes")} />
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/admin")}
          disabled={pending}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Guardando…
            </>
          ) : isEdit ? (
            "Guardar cambios"
          ) : (
            "Registrar familia"
          )}
        </Button>
      </div>
    </form>
  );
}

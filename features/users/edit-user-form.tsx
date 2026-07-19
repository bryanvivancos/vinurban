"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  updateUserSchema,
  type UpdateUserValues,
} from "@/lib/validations/user";
import { updateUser } from "@/services/users";
import type { Profile } from "@/types/database";

export function EditUserForm({ user }: { user: Profile }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isSuperAdmin = user.role === "superadmin";
  const [role, setRole] = useState<"admin" | "vigilante">(
    user.role === "vigilante" ? "vigilante" : "admin"
  );
  const [isActive, setIsActive] = useState(user.is_active);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<UpdateUserValues>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      name: user.name,
      username: user.username ?? "",
      role: user.role === "vigilante" ? "vigilante" : "admin",
      is_active: user.is_active,
    },
  });

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const payload: UpdateUserValues = {
        name: values.name,
        username: values.username,
        is_active: isActive,
      };
      if (!isSuperAdmin) {
        payload.role = role;
      }

      const result = await updateUser(user.id, payload);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Usuario actualizado");
      router.push("/admin/users");
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="name">Nombre *</Label>
        <Input id="name" {...register("name")} />
        {errors.name && (
          <p className="text-sm text-destructive">{errors.name.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="username">Usuario *</Label>
        <Input id="username" autoComplete="off" {...register("username")} />
        {errors.username && (
          <p className="text-sm text-destructive">{errors.username.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label>Rol</Label>
        {isSuperAdmin ? (
          <Input value="SuperAdmin" disabled />
        ) : (
          <Select
            value={role}
            onValueChange={(v) => {
              if (v === "admin" || v === "vigilante") setRole(v);
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="admin">Administrador</SelectItem>
              <SelectItem value="vigilante">Vigilante</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>
      <div className="space-y-2">
        <Label>Estado</Label>
        <Select
          value={isActive ? "active" : "inactive"}
          onValueChange={(v) => setIsActive(v === "active")}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Activo</SelectItem>
            <SelectItem value="inactive">Desactivado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/admin/users")}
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
          ) : (
            "Guardar cambios"
          )}
        </Button>
      </div>
    </form>
  );
}

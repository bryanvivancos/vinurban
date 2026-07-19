import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreateUserForm } from "@/features/users/create-user-form";

export default function NewUserPage() {
  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon-sm"
          render={<Link href="/admin/users" />}
        >
          <ArrowLeft className="size-4" />
          <span className="sr-only">Volver</span>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Nuevo usuario</h1>
          <p className="text-sm text-muted-foreground">
            Solo roles Administrador o Vigilante
          </p>
        </div>
      </div>
      <div className="rounded-2xl border bg-card p-6 shadow-sm">
        <CreateUserForm />
      </div>
    </div>
  );
}

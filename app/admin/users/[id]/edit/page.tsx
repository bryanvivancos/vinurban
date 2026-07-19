import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EditUserForm } from "@/features/users/edit-user-form";
import { getUserById } from "@/services/users";

type Params = Promise<{ id: string }>;

export default async function EditUserPage({ params }: { params: Params }) {
  const { id } = await params;
  const user = await getUserById(id);
  if (!user) notFound();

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
          <h1 className="text-2xl font-bold tracking-tight">Editar usuario</h1>
          <p className="text-sm text-muted-foreground">
            {user.username ?? user.email}
          </p>
        </div>
      </div>
      <div className="rounded-2xl border bg-card p-6 shadow-sm">
        <EditUserForm user={user} />
      </div>
    </div>
  );
}

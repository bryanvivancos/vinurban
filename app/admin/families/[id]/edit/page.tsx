import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FamilyForm } from "@/features/families/family-form";
import { QrDialog } from "@/features/families/qr-dialog";
import { getFamilyById } from "@/services/families";

type Params = Promise<{ id: string }>;

export default async function EditFamilyPage({
  params,
}: {
  params: Params;
}) {
  const { id } = await params;
  const family = await getFamilyById(id);
  if (!family) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon-sm"
            render={<Link href="/admin" />}
          >
            <ArrowLeft className="size-4" />
            <span className="sr-only">Volver</span>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Editar familia
            </h1>
            <p className="text-sm text-muted-foreground">{family.address}</p>
          </div>
        </div>
        <QrDialog family={family} />
      </div>
      <div className="rounded-2xl border bg-card p-6 shadow-sm">
        <FamilyForm family={family} />
      </div>
    </div>
  );
}

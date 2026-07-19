import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FamilyForm } from "@/features/families/family-form";

export default function NewFamilyPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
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
            Registrar familia
          </h1>
          <p className="text-sm text-muted-foreground">
            Se generará un QR único automáticamente
          </p>
        </div>
      </div>
      <div className="rounded-2xl border bg-card p-6 shadow-sm">
        <FamilyForm />
      </div>
    </div>
  );
}

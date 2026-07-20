"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { QrCode, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { downloadAllQrsPdf } from "@/lib/qr";
import type { FamilyWithStatus } from "@/types/database";

export function DownloadQrsPdfButton({
  families,
}: {
  families: FamilyWithStatus[];
}) {
  const [pending, startTransition] = useTransition();

  const onDownload = () => {
    if (!families.length) {
      toast.error("No hay familias para exportar");
      return;
    }

    startTransition(async () => {
      try {
        await downloadAllQrsPdf(families);
        toast.success(`PDF con ${families.length} QR descargado`);
      } catch {
        toast.error("No se pudo generar el PDF");
      }
    });
  };

  return (
    <Button variant="outline" onClick={onDownload} disabled={pending}>
      {pending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <QrCode className="size-4" />
      )}
      {pending ? "Generando PDF…" : "QRs PDF"}
    </Button>
  );
}

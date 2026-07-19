"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Download, Loader2, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { downloadQrDataUrl, generateQrDataUrl, printQrDataUrl } from "@/lib/qr";
import type { FamilyWithStatus } from "@/types/database";

export function QrDialog({ family }: { family: FamilyWithStatus }) {
  const [open, setOpen] = useState(false);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    startTransition(async () => {
      try {
        const url = await generateQrDataUrl(family.qr_code);
        setDataUrl(url);
      } catch {
        toast.error("No se pudo generar el QR");
      }
    });
  }, [open, family.qr_code]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button variant="outline" size="sm" />}
      >
        QR
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Código QR</DialogTitle>
          <DialogDescription>
            {family.owner_name} — {family.address}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4 py-2">
          {pending || !dataUrl ? (
            <div className="flex size-64 items-center justify-center rounded-lg border bg-muted">
              <Loader2 className="size-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={dataUrl}
              alt={`QR de ${family.owner_name}`}
              className="size-64 rounded-lg border bg-white p-2"
            />
          )}
          <div className="flex w-full gap-2">
            <Button
              className="flex-1"
              variant="outline"
              disabled={!dataUrl}
              onClick={() => {
                if (!dataUrl) return;
                downloadQrDataUrl(
                  dataUrl,
                  `qr-${family.owner_name.replace(/\s+/g, "-").toLowerCase()}.png`
                );
                toast.success("QR descargado");
              }}
            >
              <Download className="size-4" />
              Descargar
            </Button>
            <Button
              className="flex-1"
              disabled={!dataUrl}
              onClick={() => {
                if (!dataUrl) return;
                printQrDataUrl(dataUrl, family.owner_name);
              }}
            >
              <Printer className="size-4" />
              Imprimir
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

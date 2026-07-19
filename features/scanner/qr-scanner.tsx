"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Loader2, ScanLine } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PaymentStatusBadge } from "@/components/payment-status-badge";
import { formatPaidUntilShort } from "@/lib/payment-status";
import { lookupFamilyByQr } from "@/services/families";
import type { FamilyWithStatus } from "@/types/database";
import { cn } from "@/lib/utils";

type ScanResult =
  | { kind: "found"; family: FamilyWithStatus }
  | { kind: "not_found" };

const SCANNER_ID = "vigilante-qr-reader";

export function QrScanner() {
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const handlingRef = useRef(false);

  const stopScanner = useCallback(async () => {
    const scanner = scannerRef.current;
    if (!scanner) return;
    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
      scanner.clear();
    } catch {
      // ignore stop errors
    }
    scannerRef.current = null;
    setScanning(false);
  }, []);

  const handleDecoded = useCallback(
    async (decodedText: string) => {
      if (handlingRef.current) return;
      handlingRef.current = true;
      setLoading(true);
      await stopScanner();

      try {
        const family = await lookupFamilyByQr(decodedText);
        if (!family) {
          setResult({ kind: "not_found" });
        } else {
          setResult({ kind: "found", family });
        }
      } catch {
        toast.error("Error al consultar el QR");
        setResult({ kind: "not_found" });
      } finally {
        setLoading(false);
        handlingRef.current = false;
      }
    },
    [stopScanner]
  );

  const startScanner = useCallback(async () => {
    setResult(null);
    setScanning(true);

    // Wait for DOM node
    await new Promise((r) => setTimeout(r, 50));

    try {
      const scanner = new Html5Qrcode(SCANNER_ID);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (text) => {
          void handleDecoded(text);
        },
        () => undefined
      );
    } catch {
      setScanning(false);
      toast.error("No se pudo acceder a la cámara");
    }
  }, [handleDecoded]);

  useEffect(() => {
    return () => {
      void stopScanner();
    };
  }, [stopScanner]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="size-10 animate-spin text-teal-700" />
        <p className="text-muted-foreground">Consultando…</p>
      </div>
    );
  }

  if (result) {
    return <ScanResultView result={result} onRescan={startScanner} />;
  }

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-6 px-4">
      {!scanning ? (
        <>
          <div className="flex size-24 items-center justify-center rounded-full bg-teal-100 text-teal-800">
            <ScanLine className="size-12" />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight">Escanear QR</h1>
            <p className="mt-2 text-muted-foreground">
              Apunta la cámara al código de la vivienda
            </p>
          </div>
          <Button
            size="lg"
            className="h-14 w-full max-w-xs text-lg bg-teal-700 hover:bg-teal-800"
            onClick={() => void startScanner()}
          >
            <ScanLine className="size-5" />
            Escanear QR
          </Button>
        </>
      ) : (
        <>
          <div
            id={SCANNER_ID}
            className="w-full max-w-md overflow-hidden rounded-2xl border bg-black"
          />
          <Button variant="outline" onClick={() => void stopScanner()}>
            Cancelar
          </Button>
        </>
      )}
    </div>
  );
}

function ScanResultView({
  result,
  onRescan,
}: {
  result: ScanResult;
  onRescan: () => void;
}) {
  if (result.kind === "not_found") {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-6 px-4">
        <div className="w-full max-w-md rounded-2xl border-2 border-red-200 bg-red-50 p-8 text-center">
          <p className="text-2xl font-bold tracking-wide text-red-800">
            QR NO REGISTRADO
          </p>
          <p className="mt-2 text-sm text-red-700/80">
            Este código no pertenece a ninguna familia.
          </p>
        </div>
        <Button
          size="lg"
          className="h-14 w-full max-w-xs text-lg"
          onClick={onRescan}
        >
          Escanear nuevamente
        </Button>
      </div>
    );
  }

  const { family } = result;
  const isOk = family.status === "al_dia";

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-6 px-4 py-8">
      <div
        className={cn(
          "w-full max-w-md rounded-2xl border-2 p-8 text-center shadow-sm",
          isOk
            ? "border-emerald-200 bg-emerald-50"
            : "border-red-200 bg-red-50"
        )}
      >
        <div className="mb-6 flex justify-center">
          <PaymentStatusBadge status={family.status} size="lg" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">{family.owner_name}</h2>
        <p className="mt-2 text-base text-slate-600">{family.address}</p>
        <p className="mt-4 text-sm font-medium text-slate-500">
          Pagado hasta:{" "}
          <span className="tabular-nums text-slate-800">
            {formatPaidUntilShort(family.paid_until_date)}
          </span>
        </p>
      </div>
      <Button
        size="lg"
        className="h-14 w-full max-w-xs text-lg bg-teal-700 hover:bg-teal-800"
        onClick={onRescan}
      >
        Escanear nuevamente
      </Button>
    </div>
  );
}

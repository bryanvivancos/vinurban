"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Download,
  Upload,
  FileSpreadsheet,
  FileText,
  Loader2,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  downloadImportTemplate,
  exportFamiliesCsv,
  exportFamiliesXlsx,
  parseFamiliesFile,
} from "@/lib/families-import-export";
import { importFamilies } from "@/services/families";
import type { FamilyWithStatus } from "@/types/database";

export function FamiliesImportExport({
  families,
}: {
  families: FamilyWithStatus[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [preview, setPreview] = useState<{
    count: number;
    parseErrors: { row: number; message: string }[];
    rows: Parameters<typeof importFamilies>[0];
  } | null>(null);

  const onPickFile = () => inputRef.current?.click();

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const name = file.name.toLowerCase();
    if (!name.endsWith(".csv") && !name.endsWith(".xlsx") && !name.endsWith(".xls")) {
      toast.error("Usa un archivo .csv o .xlsx");
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const { rows, errors } = parseFamiliesFile(buffer);

      if (!rows.length && errors.length) {
        toast.error(errors[0]?.message ?? "No se pudo leer el archivo");
        return;
      }

      if (!rows.length) {
        toast.error("El archivo no tiene filas válidas");
        return;
      }

      setPreview({ count: rows.length, parseErrors: errors, rows });
      setPreviewOpen(true);
    } catch {
      toast.error("No se pudo leer el archivo");
    }
  };

  const onConfirmImport = () => {
    if (!preview) return;
    startTransition(async () => {
      const result = await importFamilies(preview.rows);
      if ("error" in result && result.error) {
        toast.error(result.error);
        return;
      }

      const { imported, errors, total } = result as {
        imported: number;
        errors: { row: number; message: string }[];
        total: number;
      };

      setPreviewOpen(false);
      setPreview(null);

      if (imported === 0) {
        toast.error(
          errors[0]?.message ?? "No se importó ninguna familia"
        );
        return;
      }

      if (errors.length) {
        toast.warning(
          `Importadas ${imported} de ${total}. ${errors.length} con error.`
        );
      } else {
        toast.success(`Se importaron ${imported} familias`);
      }

      router.refresh();
    });
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
        className="hidden"
        onChange={onFileChange}
      />

      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="outline" />}
        >
          <Download className="size-4" />
          Exportar
          <ChevronDown className="size-3.5 opacity-60" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Formato</DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() => {
                if (!families.length) {
                  toast.error("No hay familias para exportar");
                  return;
                }
                exportFamiliesXlsx(families);
                toast.success("Excel descargado");
              }}
            >
              <FileSpreadsheet className="size-4" />
              Excel (.xlsx)
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                if (!families.length) {
                  toast.error("No hay familias para exportar");
                  return;
                }
                exportFamiliesCsv(families);
                toast.success("CSV descargado");
              }}
            >
              <FileText className="size-4" />
              CSV (.csv)
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="outline" />}
        >
          <Upload className="size-4" />
          Importar
          <ChevronDown className="size-3.5 opacity-60" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={onPickFile}>
              <Upload className="size-4" />
              Subir CSV / Excel
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>Plantilla</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => downloadImportTemplate("xlsx")}>
              <FileSpreadsheet className="size-4" />
              Descargar Excel
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => downloadImportTemplate("csv")}>
              <FileText className="size-4" />
              Descargar CSV
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirmar importación</DialogTitle>
            <DialogDescription>
              Se importarán {preview?.count ?? 0} familias nuevas. Las
              direcciones duplicadas se omitirán.
            </DialogDescription>
          </DialogHeader>

          {preview && preview.parseErrors.length > 0 && (
            <div className="max-h-32 overflow-y-auto rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <p className="font-medium">
                {preview.parseErrors.length} fila(s) con error de formato:
              </p>
              <ul className="mt-1 list-inside list-disc">
                {preview.parseErrors.slice(0, 5).map((err) => (
                  <li key={`${err.row}-${err.message}`}>
                    Fila {err.row}: {err.message}
                  </li>
                ))}
                {preview.parseErrors.length > 5 && (
                  <li>…y {preview.parseErrors.length - 5} más</li>
                )}
              </ul>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setPreviewOpen(false)}
              disabled={pending}
            >
              Cancelar
            </Button>
            <Button onClick={onConfirmImport} disabled={pending}>
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Importando…
                </>
              ) : (
                `Importar ${preview?.count ?? 0}`
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

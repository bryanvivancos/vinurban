import * as XLSX from "xlsx";
import { parseISO, isValid, format } from "date-fns";
import { familySchema } from "@/lib/validations/family";
import type { FamilyWithStatus } from "@/types/database";

export const EXPORT_HEADERS = [
  "propietario",
  "telefono",
  "calle",
  "manzana",
  "lote",
  "etapa",
  "observaciones",
  "pagado_hasta",
  "estado",
  "direccion",
] as const;

export const IMPORT_HEADERS = [
  "propietario",
  "telefono",
  "calle",
  "manzana",
  "lote",
  "etapa",
  "observaciones",
  "pagado_hasta",
] as const;

const HEADER_ALIASES: Record<string, (typeof IMPORT_HEADERS)[number]> = {
  propietario: "propietario",
  owner_name: "propietario",
  owner: "propietario",
  nombre: "propietario",
  telefono: "telefono",
  phone: "telefono",
  tel: "telefono",
  calle: "calle",
  street: "calle",
  manzana: "manzana",
  block: "manzana",
  mz: "manzana",
  lote: "lote",
  lot: "lote",
  etapa: "etapa",
  stage: "etapa",
  observaciones: "observaciones",
  notes: "observaciones",
  notas: "observaciones",
  pagado_hasta: "pagado_hasta",
  paid_until: "pagado_hasta",
  paid_until_date: "pagado_hasta",
};

export type ImportFamilyRow = {
  owner_name: string;
  phone: string | null;
  street: string;
  block: string;
  lot: string;
  stage: string;
  notes: string | null;
  paid_until_date: string;
};

export type ParseImportResult = {
  rows: ImportFamilyRow[];
  errors: { row: number; message: string }[];
};

function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "_");
}

function cellString(value: unknown): string {
  if (value == null) return "";
  if (value instanceof Date) {
    if (!isValid(value)) return "";
    return format(value, "yyyy-MM-dd");
  }
  return String(value).trim();
}

/** Accept YYYY-MM-DD, DD/MM/YYYY, or Excel serial dates already stringified. */
export function parsePaidUntilDate(raw: string): string | null {
  const value = raw.trim();
  if (!value) return "1970-01-01";

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const d = parseISO(value);
    return isValid(d) ? value : null;
  }

  const dmy = value.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    const d = new Date(year, month - 1, day);
    if (
      d.getFullYear() === year &&
      d.getMonth() === month - 1 &&
      d.getDate() === day
    ) {
      return format(d, "yyyy-MM-dd");
    }
    return null;
  }

  // Excel serial date number as string
  if (/^\d+(\.\d+)?$/.test(value)) {
    const serial = Number(value);
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    const d = new Date(excelEpoch.getTime() + serial * 86400000);
    if (isValid(d)) return format(d, "yyyy-MM-dd");
  }

  return null;
}

function mapRow(
  raw: Record<string, unknown>,
  headerMap: Map<string, (typeof IMPORT_HEADERS)[number]>,
  rowNumber: number
): { row?: ImportFamilyRow; error?: { row: number; message: string } } {
  const get = (key: (typeof IMPORT_HEADERS)[number]) => {
    for (const [col, mapped] of headerMap) {
      if (mapped === key) return cellString(raw[col]);
    }
    return "";
  };

  const paidRaw = get("pagado_hasta");
  const paidUntil = parsePaidUntilDate(paidRaw);
  if (paidUntil == null) {
    return {
      error: {
        row: rowNumber,
        message: `Fecha pagado_hasta inválida: "${paidRaw}"`,
      },
    };
  }

  const parsed = familySchema.safeParse({
    owner_name: get("propietario"),
    phone: get("telefono"),
    street: get("calle"),
    block: get("manzana"),
    lot: get("lote"),
    stage: get("etapa"),
    notes: get("observaciones"),
  });

  if (!parsed.success) {
    return {
      error: {
        row: rowNumber,
        message: parsed.error.issues[0]?.message ?? "Datos inválidos",
      },
    };
  }

  return {
    row: {
      ...parsed.data,
      paid_until_date: paidUntil,
    },
  };
}

function sheetToObjects(sheet: XLSX.WorkSheet): Record<string, unknown>[] {
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
    raw: false,
  });
}

export function parseFamiliesFile(buffer: ArrayBuffer): ParseImportResult {
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    return { rows: [], errors: [{ row: 0, message: "Archivo vacío" }] };
  }

  const sheet = workbook.Sheets[sheetName];
  const objects = sheetToObjects(sheet);
  if (objects.length === 0) {
    return { rows: [], errors: [{ row: 0, message: "No hay filas de datos" }] };
  }

  const first = objects[0];
  const headerMap = new Map<string, (typeof IMPORT_HEADERS)[number]>();
  for (const key of Object.keys(first)) {
    const normalized = normalizeHeader(key);
    const mapped = HEADER_ALIASES[normalized];
    if (mapped) headerMap.set(key, mapped);
  }

  const present = new Set(headerMap.values());
  if (!present.has("propietario")) {
    return {
      rows: [],
      errors: [{ row: 0, message: "Falta columna: propietario" }],
    };
  }

  const rows: ImportFamilyRow[] = [];
  const errors: { row: number; message: string }[] = [];

  objects.forEach((obj, index) => {
    const rowNumber = index + 2; // 1-based + header
    const allEmpty = IMPORT_HEADERS.every((h) => {
      for (const [col, mapped] of headerMap) {
        if (mapped === h && cellString(obj[col])) return false;
      }
      return true;
    });
    if (allEmpty) return;

    const result = mapRow(obj, headerMap, rowNumber);
    if (result.error) errors.push(result.error);
    else if (result.row) rows.push(result.row);
  });

  return { rows, errors };
}

export function familiesToExportRows(families: FamilyWithStatus[]) {
  return families.map((f) => ({
    propietario: f.owner_name,
    telefono: f.phone ?? "",
    calle: f.street,
    manzana: f.block,
    lote: f.lot,
    etapa: f.stage,
    observaciones: f.notes ?? "",
    pagado_hasta: f.paid_until_date,
    estado: f.status === "al_dia" ? "AL DÍA" : "PENDIENTE",
    direccion: f.address,
  }));
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportFamiliesCsv(families: FamilyWithStatus[]) {
  const rows = familiesToExportRows(families);
  const sheet = XLSX.utils.json_to_sheet(rows, {
    header: [...EXPORT_HEADERS],
  });
  const csv = XLSX.utils.sheet_to_csv(sheet);
  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });
  downloadBlob(blob, `familias-${format(new Date(), "yyyy-MM-dd")}.csv`);
}

export function exportFamiliesXlsx(families: FamilyWithStatus[]) {
  const rows = familiesToExportRows(families);
  const sheet = XLSX.utils.json_to_sheet(rows, {
    header: [...EXPORT_HEADERS],
  });
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Familias");
  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  downloadBlob(blob, `familias-${format(new Date(), "yyyy-MM-dd")}.xlsx`);
}

export function downloadImportTemplate(formatType: "csv" | "xlsx") {
  const sample = [
    {
      propietario: "Ejemplo Propietario",
      telefono: "999888777",
      calle: "Los Pinos",
      manzana: "B",
      lote: "12",
      etapa: "4",
      observaciones: "",
      pagado_hasta: "2026-07-31",
    },
  ];
  const sheet = XLSX.utils.json_to_sheet(sample, {
    header: [...IMPORT_HEADERS],
  });

  if (formatType === "csv") {
    const csv = XLSX.utils.sheet_to_csv(sheet);
    downloadBlob(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }),
      "plantilla-familias.csv"
    );
    return;
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Familias");
  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  downloadBlob(
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    "plantilla-familias.xlsx"
  );
}

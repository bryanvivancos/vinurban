import { endOfMonth, format, isBefore, parseISO, startOfDay } from "date-fns";
import type { PaymentStatus } from "@/types/database";

/** Convert month (1-12) + year → last day of that month as YYYY-MM-DD. */
export function paidUntilFromMonthYear(month: number, year: number): string {
  const date = endOfMonth(new Date(year, month - 1, 1));
  return format(date, "yyyy-MM-dd");
}

export function getPaymentStatus(
  paidUntilDate: string,
  today: Date = new Date()
): PaymentStatus {
  const paidUntil = startOfDay(parseISO(paidUntilDate));
  const current = startOfDay(today);
  return isBefore(paidUntil, current) ? "pendiente" : "al_dia";
}

export function formatPaidUntil(paidUntilDate: string): string {
  const date = parseISO(paidUntilDate);
  return format(date, "MMMM yyyy");
}

export function formatPaidUntilShort(paidUntilDate: string): string {
  return format(parseISO(paidUntilDate), "dd/MM/yyyy");
}

export const MONTHS = [
  { value: 1, label: "Enero" },
  { value: 2, label: "Febrero" },
  { value: 3, label: "Marzo" },
  { value: 4, label: "Abril" },
  { value: 5, label: "Mayo" },
  { value: 6, label: "Junio" },
  { value: 7, label: "Julio" },
  { value: 8, label: "Agosto" },
  { value: 9, label: "Septiembre" },
  { value: 10, label: "Octubre" },
  { value: 11, label: "Noviembre" },
  { value: 12, label: "Diciembre" },
] as const;

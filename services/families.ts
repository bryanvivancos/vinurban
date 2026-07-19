"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/supabase/server";
import { formatAddress } from "@/lib/address";
import { getPaymentStatus, paidUntilFromMonthYear } from "@/lib/payment-status";
import {
  familySchema,
  paymentUpdateSchema,
  type FamilyFormValues,
} from "@/lib/validations/family";
import { requireRole } from "@/services/auth";
import type {
  DashboardStats,
  Family,
  FamilyFilters,
  FamilyWithStatus,
} from "@/types/database";

function enrichFamily(family: Family): FamilyWithStatus {
  return {
    ...family,
    address: formatAddress(family),
    status: getPaymentStatus(family.paid_until_date),
  };
}

function isUniqueViolation(error: { code?: string; message?: string }) {
  return error.code === "23505";
}

export async function listFamilies(
  filters: FamilyFilters = {}
): Promise<FamilyWithStatus[]> {
  await requireRole(["admin", "superadmin"]);
  const supabase = await createClient();

  let query = supabase.from("families").select("*").order("owner_name");

  if (filters.ownerQuery?.trim()) {
    query = query.ilike("owner_name", `%${filters.ownerQuery.trim()}%`);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let families = (data as Family[]).map(enrichFamily);

  if (filters.addressQuery?.trim()) {
    const q = filters.addressQuery.trim().toLowerCase();
    families = families.filter((f) => f.address.toLowerCase().includes(q));
  }

  if (filters.status && filters.status !== "all") {
    families = families.filter((f) => f.status === filters.status);
  }

  return families;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  await requireRole(["admin", "superadmin"]);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("families")
    .select("paid_until_date");

  if (error) throw new Error(error.message);

  const rows = data ?? [];
  let alDia = 0;
  let pendiente = 0;

  for (const row of rows) {
    if (getPaymentStatus(row.paid_until_date) === "al_dia") alDia += 1;
    else pendiente += 1;
  }

  return { total: rows.length, alDia, pendiente };
}

export async function getFamilyById(id: string): Promise<FamilyWithStatus | null> {
  await requireRole(["admin", "superadmin", "vigilante"]);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("families")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;
  return enrichFamily(data as Family);
}

/** Vigilante lookup by QR payload (family UUID). */
export async function lookupFamilyByQr(
  qrPayload: string
): Promise<FamilyWithStatus | null> {
  await requireRole(["admin", "superadmin", "vigilante"]);
  const id = qrPayload.trim();
  if (!id) return null;
  return getFamilyById(id);
}

export async function createFamily(raw: FamilyFormValues) {
  await requireRole(["admin", "superadmin"]);
  const parsed = familySchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const supabase = await createClient();
  const id = crypto.randomUUID();

  const { data, error } = await supabase
    .from("families")
    .insert({
      id,
      owner_name: parsed.data.owner_name,
      phone: parsed.data.phone,
      street: parsed.data.street,
      block: parsed.data.block,
      lot: parsed.data.lot,
      stage: parsed.data.stage,
      notes: parsed.data.notes,
      qr_code: id,
      paid_until_date: "1970-01-01",
    })
    .select("*")
    .single();

  if (error) {
    if (isUniqueViolation(error)) {
      return { error: "Ya existe una familia en esa dirección" };
    }
    return { error: error.message };
  }

  revalidatePath("/admin");
  return { data: enrichFamily(data as Family) };
}

export async function updateFamily(id: string, raw: FamilyFormValues) {
  await requireRole(["admin", "superadmin"]);
  const parsed = familySchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("families")
    .update({
      owner_name: parsed.data.owner_name,
      phone: parsed.data.phone,
      street: parsed.data.street,
      block: parsed.data.block,
      lot: parsed.data.lot,
      stage: parsed.data.stage,
      notes: parsed.data.notes,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    if (isUniqueViolation(error)) {
      return { error: "Ya existe una familia en esa dirección" };
    }
    return { error: error.message };
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/families/${id}/edit`);
  return { data: enrichFamily(data as Family) };
}

export async function deleteFamily(id: string) {
  await requireRole(["admin", "superadmin"]);
  const supabase = await createClient();
  const { error } = await supabase.from("families").delete().eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/admin");
  return { success: true };
}

export async function updateFamilyPayment(
  id: string,
  month: number,
  year: number
) {
  await requireRole(["admin", "superadmin"]);
  const parsed = paymentUpdateSchema.safeParse({ month, year });
  if (!parsed.success) {
    return { error: "Mes o año inválido" };
  }

  const paidUntil = paidUntilFromMonthYear(parsed.data.month, parsed.data.year);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("families")
    .update({ paid_until_date: paidUntil })
    .eq("id", id)
    .select("*")
    .single();

  if (error) return { error: error.message };

  revalidatePath("/admin");
  return { data: enrichFamily(data as Family) };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

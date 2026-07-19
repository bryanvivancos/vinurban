export type UserRole = "superadmin" | "admin" | "vigilante";

export type AssignableRole = "admin" | "vigilante";

export type PaymentStatus = "al_dia" | "pendiente";

export type Profile = {
  id: string;
  name: string;
  email: string | null;
  username: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Family = {
  id: string;
  owner_name: string;
  phone: string | null;
  street: string;
  block: string;
  lot: string;
  stage: string;
  notes: string | null;
  qr_code: string;
  paid_until_date: string;
  created_at: string;
  updated_at: string;
};

export type FamilyWithStatus = Family & {
  address: string;
  status: PaymentStatus;
};

export type FamilyInsert = {
  owner_name: string;
  phone?: string | null;
  street: string;
  block: string;
  lot: string;
  stage: string;
  notes?: string | null;
  qr_code: string;
  paid_until_date?: string;
};

export type FamilyUpdate = Partial<
  Omit<FamilyInsert, "qr_code"> & { paid_until_date: string }
>;

export type FamilyFilters = {
  ownerQuery?: string;
  addressQuery?: string;
  status?: "all" | PaymentStatus;
};

export type DashboardStats = {
  total: number;
  alDia: number;
  pendiente: number;
};

export function canAccessAdmin(role: UserRole): boolean {
  return role === "admin" || role === "superadmin";
}

export function homePathForRole(role: UserRole): string {
  return role === "vigilante" ? "/guard" : "/admin";
}

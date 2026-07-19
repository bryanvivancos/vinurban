import { createClient } from "@/supabase/server";
import type { Profile, UserRole } from "@/types/database";

export async function getSessionUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data, error } = await supabase
    .from("users")
    .select("id, name, email, username, role, is_active, created_at, updated_at")
    .eq("id", user.id)
    .single();

  if (error || !data) return null;
  return data as Profile;
}

export async function requireRole(roles: UserRole[]): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (
    !profile ||
    !profile.is_active ||
    !roles.includes(profile.role)
  ) {
    throw new Error("Unauthorized");
  }
  return profile;
}

export async function requireSuperAdmin(): Promise<Profile> {
  return requireRole(["superadmin"]);
}

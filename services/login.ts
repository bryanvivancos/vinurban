"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/supabase/admin";
import { createClient } from "@/supabase/server";
import {
  isLikelyEmail,
  normalizeUsername,
  toAuthEmail,
} from "@/lib/auth-identity";
import { loginSchema, type LoginValues } from "@/lib/validations/family";
import { homePathForRole, type UserRole } from "@/types/database";

async function resolveAuthEmail(login: string): Promise<string> {
  const value = login.trim();

  // SuperAdmin creado en Supabase puede seguir entrando con su correo real
  if (isLikelyEmail(value)) {
    return value.toLowerCase();
  }

  const username = normalizeUsername(value);

  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("users")
      .select("email")
      .eq("username", username)
      .maybeSingle();

    if (data?.email) return data.email;
  } catch {
    // Si falta service role, usar email sintético
  }

  return toAuthEmail(username);
}

export async function signIn(values: LoginValues) {
  const parsed = loginSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const email = await resolveAuthEmail(parsed.data.login);
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: "Usuario o contraseña incorrectos" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "No se pudo iniciar sesión" };

  const { data: profile } = await supabase
    .from("users")
    .select("role, is_active")
    .eq("id", user.id)
    .single();

  if (!profile) {
    await supabase.auth.signOut();
    return { error: "Perfil de usuario no encontrado" };
  }

  if (!profile.is_active) {
    await supabase.auth.signOut();
    return { error: "Tu cuenta se encuentra deshabilitada" };
  }

  redirect(homePathForRole(profile.role as UserRole));
}

"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/supabase/admin";
import { createClient } from "@/supabase/server";
import { requireSuperAdmin } from "@/services/auth";
import {
  normalizeUsername,
  toAuthEmail,
} from "@/lib/auth-identity";
import {
  createUserSchema,
  updateUserSchema,
  type CreateUserValues,
  type UpdateUserValues,
} from "@/lib/validations/user";
import type { Profile } from "@/types/database";

const PROFILE_SELECT =
  "id, name, email, username, role, is_active, created_at, updated_at";

export async function listUsers(query?: string): Promise<Profile[]> {
  await requireSuperAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("users")
    .select(PROFILE_SELECT)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  const users = (data ?? []) as Profile[];
  const term = query?.trim().toLowerCase();
  if (!term) return users;

  return users.filter(
    (u) =>
      u.name.toLowerCase().includes(term) ||
      (u.username?.toLowerCase().includes(term) ?? false)
  );
}

export async function getUserById(id: string): Promise<Profile | null> {
  await requireSuperAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("users")
    .select(PROFILE_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as Profile | null;
}

export async function createUser(raw: CreateUserValues) {
  await requireSuperAdmin();
  const parsed = createUserSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const { name, password, role } = parsed.data;
  const username = normalizeUsername(parsed.data.username);
  const email = toAuthEmail(username);
  const admin = createAdminClient();

  const { data: existing } = await admin
    .from("users")
    .select("id")
    .eq("username", username)
    .maybeSingle();

  if (existing) {
    return { error: "Ya existe un usuario con ese nombre de usuario" };
  }

  const { data: created, error: createError } =
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name, role, username },
    });

  if (createError || !created.user) {
    const message = createError?.message ?? "No se pudo crear el usuario";
    if (message.toLowerCase().includes("already")) {
      return { error: "Ya existe un usuario con ese nombre de usuario" };
    }
    return { error: message };
  }

  const { error: updateError } = await admin
    .from("users")
    .update({
      name,
      email,
      username,
      role,
      is_active: true,
    })
    .eq("id", created.user.id);

  if (updateError) {
    return {
      error: `Usuario creado en Auth pero falló el perfil: ${updateError.message}`,
    };
  }

  revalidatePath("/admin/users");
  return { success: true, id: created.user.id };
}

export async function updateUser(id: string, raw: UpdateUserValues) {
  const actor = await requireSuperAdmin();
  const parsed = updateUserSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  if (id === actor.id && !parsed.data.is_active) {
    return { error: "No puedes desactivar tu propia cuenta" };
  }

  const existing = await getUserById(id);
  if (!existing) return { error: "Usuario no encontrado" };

  if (existing.role === "superadmin" && parsed.data.role) {
    return { error: "No se puede cambiar el rol de un SuperAdmin desde la app" };
  }

  const username = normalizeUsername(parsed.data.username);
  const admin = createAdminClient();

  if (username !== existing.username) {
    const { data: taken } = await admin
      .from("users")
      .select("id")
      .eq("username", username)
      .neq("id", id)
      .maybeSingle();

    if (taken) {
      return { error: "Ya existe un usuario con ese nombre de usuario" };
    }

    const email = toAuthEmail(username);
    const { error: authError } = await admin.auth.admin.updateUserById(id, {
      email,
      email_confirm: true,
      user_metadata: { username, name: parsed.data.name },
    });
    if (authError) return { error: authError.message };

    const payload: Record<string, unknown> = {
      name: parsed.data.name,
      username,
      email,
      is_active: parsed.data.is_active,
    };
    if (existing.role !== "superadmin" && parsed.data.role) {
      payload.role = parsed.data.role;
    }

    const { error } = await admin.from("users").update(payload).eq("id", id);
    if (error) return { error: error.message };
  } else {
    const payload: Record<string, unknown> = {
      name: parsed.data.name,
      is_active: parsed.data.is_active,
    };
    if (existing.role !== "superadmin" && parsed.data.role) {
      payload.role = parsed.data.role;
    }

    const { error } = await admin.from("users").update(payload).eq("id", id);
    if (error) return { error: error.message };

    await admin.auth.admin.updateUserById(id, {
      user_metadata: { username, name: parsed.data.name },
    });
  }

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${id}/edit`);
  return { success: true };
}

export async function setUserActive(id: string, isActive: boolean) {
  const actor = await requireSuperAdmin();

  if (id === actor.id && !isActive) {
    return { error: "No puedes desactivar tu propia cuenta" };
  }

  const existing = await getUserById(id);
  if (!existing) return { error: "Usuario no encontrado" };

  if (existing.role === "superadmin" && !isActive) {
    const supabase = await createClient();
    const { count } = await supabase
      .from("users")
      .select("id", { count: "exact", head: true })
      .eq("role", "superadmin")
      .eq("is_active", true);

    if ((count ?? 0) <= 1) {
      return { error: "Debe existir al menos un SuperAdmin activo" };
    }
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("users")
    .update({ is_active: isActive })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/admin/users");
  return { success: true };
}

import { z } from "zod";

export const assignableRoleSchema = z.enum(["admin", "vigilante"]);

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Mínimo 3 caracteres")
  .max(32, "Máximo 32 caracteres")
  .regex(
    /^[a-z0-9._-]+$/,
    "Solo letras, números, punto, guion o guion bajo"
  );

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "Nombre obligatorio"),
  username: usernameSchema,
  password: z.string().min(8, "Mínimo 8 caracteres"),
  role: assignableRoleSchema,
});

export type CreateUserValues = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({
  name: z.string().trim().min(2, "Nombre obligatorio"),
  username: usernameSchema,
  role: assignableRoleSchema.optional(),
  is_active: z.boolean(),
});

export type UpdateUserValues = z.infer<typeof updateUserSchema>;

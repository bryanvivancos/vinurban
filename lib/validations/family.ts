import { z } from "zod";

export const loginSchema = z.object({
  login: z.string().trim().min(2, "Usuario obligatorio"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
});

export type LoginValues = z.infer<typeof loginSchema>;

export const familySchema = z.object({
  owner_name: z.string().trim().min(2, "Nombre obligatorio"),
  phone: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
  street: z.string().trim().min(1, "Calle obligatoria"),
  block: z.string().trim().min(1, "Manzana obligatoria"),
  lot: z.string().trim().min(1, "Lote obligatorio"),
  stage: z.string().trim().min(1, "Etapa obligatoria"),
  notes: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
});

export type FamilyFormValues = z.infer<typeof familySchema>;

export const paymentUpdateSchema = z.object({
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2020).max(2100),
});

export type PaymentUpdateValues = z.infer<typeof paymentUpdateSchema>;

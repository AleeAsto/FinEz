import { z } from "zod";

const requiredText = (label: string) => z.string().trim().min(2, `Ingresa ${label}.`).max(120, "Máximo 120 caracteres.");
export const passwordSchema = z.string().min(8, "Usa al menos 8 caracteres.").max(128, "Máximo 128 caracteres.")
  .regex(/[a-z]/, "Incluye una letra minúscula.").regex(/[A-Z]/, "Incluye una letra mayúscula.").regex(/[0-9]/, "Incluye un número.");
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Ingresa un correo electrónico válido."));
export const profileSchema = z.object({
  firstName: requiredText("tus nombres"), lastName: requiredText("tus apellidos"),
  phone: z.string().trim().regex(/^(\d{7,9})?$/, "Ingresa de 7 a 9 dígitos o deja el teléfono vacío."),
});
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Ingresa tu contraseña actual.").max(128),
  password: passwordSchema, confirmPassword: z.string(),
}).refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Las contraseñas no coinciden." })
  .refine((v) => v.password !== v.currentPassword, { path: ["password"], message: "Elige una contraseña diferente a la actual." });
export const firstPasswordSchema = z.object({
  currentPassword: z.string().min(1, "Ingresa la contraseña provisional."), password: passwordSchema, confirmPassword: z.string(),
}).refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Las contraseñas no coinciden." })
  .refine((v) => v.password !== v.currentPassword, { path: ["password"], message: "Elige una contraseña diferente a la provisional." });
export const loginSchema = z.object({
  identifier: emailSchema,
  password: z.string().min(1, "Ingresa tu contraseña."),
  rememberMe: z.boolean(),
});
export const personalSchema = z.object({
  firstName: requiredText("tus nombres"), lastName: requiredText("tus apellidos"), email: emailSchema,
  phone: z.string().trim().refine((v) => !v || /^9\d{8}$/.test(v), "Ingresa un celular peruano de 9 dígitos."),
  password: passwordSchema, confirmPassword: z.string(), acceptedTerms: z.boolean().refine(Boolean, "Debes aceptar las condiciones de uso."),
}).refine((v) => v.password === v.confirmPassword, { message: "Las contraseñas no coinciden.", path: ["confirmPassword"] });
export const businessTypes = ["Bodega / Abarrotes", "Ferretería", "Farmacia / Botica", "Textil / Ropa", "Panadería", "Carnicería", "Frutería", "Bazar", "Licorería", "Peluquería / Spa", "Otro"] as const;
export const storeSchema = z.object({
  commercialName: requiredText("el nombre comercial"), legalName: z.string().trim().max(160),
  ruc: z.string().trim().min(1, "Ingresa el RUC del establecimiento.").regex(/^\d{11}$/, "El RUC debe tener 11 dígitos."),
  businessType: z.enum(businessTypes, { error: "Selecciona el giro comercial." }),
  phone: z.string().trim().refine((v) => /^\d{7,9}$/.test(v.replace(/[\s()-]/g, "")), "Ingresa un teléfono de 7 a 9 dígitos, sin +51."),
  address: z.string().trim().max(240), currency: z.literal("PEN"),
});

export const registrationSchema = z.object({
  firstName: requiredText("tus nombres"), lastName: requiredText("tus apellidos"), email: emailSchema,
  phone: z.string().trim().max(20), password: passwordSchema,
  acceptedTerms: z.literal(true, { error: "Debes aceptar las condiciones de uso." }),
  store: storeSchema, requestId: z.uuid(),
});

export function fieldErrors(error: z.ZodError): Record<string, string> {
  return Object.fromEntries(error.issues.map((issue) => [String(issue.path[0]), issue.message]));
}

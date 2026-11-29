import { z } from "zod";

const requiredText = (label: string) => z.string().trim().min(2, `Ingresa ${label}.`).max(120, "Máximo 120 caracteres.");
export const passwordSchema = z.string().min(8, "Usa al menos 8 caracteres.").max(128, "Máximo 128 caracteres.")
  .regex(/[a-z]/, "Incluye una letra minúscula.").regex(/[A-Z]/, "Incluye una letra mayúscula.").regex(/[0-9]/, "Incluye un número.");
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Ingresa un correo electrónico válido."));
export const loginSchema = z.object({
  identifier: z.string().trim().refine((v) => z.email().safeParse(v).success || /^\d{8}$|^\d{11}$/.test(v), "Ingresa un correo, DNI de 8 dígitos o RUC de 11 dígitos."),
  password: z.string().min(1, "Ingresa tu contraseña."),
  rememberMe: z.boolean(),
});
export const personalSchema = z.object({
  firstName: requiredText("tus nombres"), lastName: requiredText("tus apellidos"), email: emailSchema,
  phone: z.string().trim().refine((v) => !v || /^9\d{8}$/.test(v), "Ingresa un celular peruano de 9 dígitos."),
  password: passwordSchema, confirmPassword: z.string(), acceptedTerms: z.boolean().refine(Boolean, "Debes aceptar las condiciones de la demostración."),
}).refine((v) => v.password === v.confirmPassword, { message: "Las contraseñas no coinciden.", path: ["confirmPassword"] });
export const businessTypes = ["Bodega / Abarrotes", "Ferretería", "Farmacia / Botica", "Textil / Ropa", "Panadería", "Carnicería", "Frutería", "Bazar", "Licorería", "Peluquería / Spa", "Otro"] as const;
export const storeSchema = z.object({
  commercialName: requiredText("el nombre comercial"), legalName: z.string().trim().max(160),
  ruc: z.string().trim().refine((v) => !v || /^\d{11}$/.test(v), "El RUC debe tener 11 dígitos."),
  businessType: z.enum(businessTypes, { error: "Selecciona el giro comercial." }),
  phone: z.string().trim().refine((v) => /^\d{7,9}$/.test(v.replace(/[\s()-]/g, "")), "Ingresa un teléfono de 7 a 9 dígitos, sin +51."),
  address: z.string().trim().max(240), currency: z.literal("PEN"),
});

export function fieldErrors(error: z.ZodError): Record<string, string> {
  return Object.fromEntries(error.issues.map((issue) => [String(issue.path[0]), issue.message]));
}

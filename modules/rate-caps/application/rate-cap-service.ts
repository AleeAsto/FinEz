import { z } from "zod";
import { apiRequest } from "../../../lib/api-client";
import { capSchema } from "../../merchant/application/financial-validation";
import { decimal } from "../../merchant/domain/finance";

export type RateCap = z.infer<typeof capSchema> & { id: string };
export const percentage = (fraction: string) => decimal(fraction).mul(100).toDecimalPlaces(16).toString();

export const rateCapFormSchema = z.object({
  currency: z.enum(["PEN", "USD"]),
  valid_from: z.iso.date("Ingresa una fecha inicial válida."),
  valid_until: z.iso.date("Ingresa una fecha final válida."),
  compensatoryPercent: z.string().regex(/^\d{1,3}(\.\d{1,12})?$/, "Ingresa un porcentaje válido con hasta doce decimales."),
  source_url: z.url("Ingresa una URL válida.").startsWith("https://", "La fuente debe usar https://."),
  source_reference: z.string().trim().min(1, "Indica el documento o publicación de origen.").max(160),
  published_at: z.union([z.iso.date("Ingresa una fecha de publicación válida."), z.literal("")]),
}).refine((v) => v.valid_until > v.valid_from, { message: "La fecha final debe ser posterior a la inicial.", path: ["valid_until"] })
  .refine((v) => !/^\d{1,3}(\.\d{1,12})?$/.test(v.compensatoryPercent) || decimal(v.compensatoryPercent).gt(0), { message: "El máximo debe ser mayor que 0 y menor que 1000 %.", path: ["compensatoryPercent"] });

export function rateCapPayload(input: unknown) {
  const { compensatoryPercent, published_at, ...fields } = rateCapFormSchema.parse(input);
  const compensatory = decimal(compensatoryPercent).div(100);
  return capSchema.parse({
    ...fields,
    max_compensatory_tea: compensatory.toFixed(16),
    max_moratory_tea: compensatory.mul("0.15").toFixed(16),
    ...(published_at ? { published_at } : {}),
  });
}

export function capStatus(cap: Pick<RateCap, "valid_from" | "valid_until">, date: string) {
  return date < cap.valid_from ? "Próximo" : date >= cap.valid_until ? "Vencido" : "Vigente";
}

export const rateCapService = {
  list: () => apiRequest<RateCap[]>("/api/finance/rate_cap"),
  create: (input: unknown) => apiRequest<{ id: string }>("/api/finance/rate_cap", "POST", { data: rateCapPayload(input) }),
};

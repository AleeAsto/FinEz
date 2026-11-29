import { z } from "zod";
import { annualEffective, decimal } from "../domain/finance";

// Decimal input is text. Reject exponents, NaN and excess scale before PostgreSQL casts.
const amount = z.string().regex(/^\d{1,10}(\.\d{1,2})?$/, "Indica un importe válido de hasta dos decimales.");
const rate = z.string().regex(/^\d{1}(\.\d{1,16})?$/, "Indica la tasa como fracción decimal, por ejemplo 0.24.");
const period = z.union([z.literal(1), z.literal(30), z.literal(60), z.literal(90), z.literal(180), z.literal(360)]);
export const conditionsSchema = z.object({
  currency: z.enum(["PEN", "USD"]), credit_limit: amount.pipe(z.string().refine((v) => decimal(v).gt(0), "El límite debe ser mayor que cero.")),
  max_installments: z.number().int().min(1).max(36),
  cutoff_day: z.number().int().min(1).max(30), cutoff_time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/),
  payment_day: z.number().int().min(1).max(30),
  comp_rate_type: z.enum(["EFFECTIVE", "NOMINAL"]), comp_rate_value: rate, comp_period_days: period, comp_capitalization_days: period.nullable(),
  mora_rate_type: z.enum(["EFFECTIVE", "NOMINAL"]), mora_rate_value: rate, mora_period_days: period, mora_capitalization_days: period.nullable(),
}).refine((v) => v.cutoff_day !== v.payment_day, "El día de corte debe ser distinto al de pago.").superRefine((v, ctx) => {
  try {
    annualEffective(v.comp_rate_type, v.comp_rate_value, v.comp_period_days, v.comp_capitalization_days);
    annualEffective(v.mora_rate_type, v.mora_rate_value, v.mora_period_days, v.mora_capitalization_days);
  } catch {
    ctx.addIssue({ code: "custom", message: "La capitalización debe corresponder al tipo y periodo de tasa." });
  }
});
export const customerSchema = z.object({
  id: z.uuid().optional(), full_name: z.string().trim().min(1).max(120),
  document_type: z.literal("DNI").default("DNI"), document_number: z.string().regex(/^\d{8}$/),
  phone: z.string().max(20).optional(), email: z.union([z.email(), z.literal("")]).optional(),
  conditions: conditionsSchema.optional(),
});
export const productSchema = z.object({
  id: z.uuid().optional(), item_type: z.enum(["PRODUCT", "SERVICE"]), code: z.string().max(40).optional(),
  name: z.string().trim().min(1).max(120), category: z.string().max(80).optional(), unit: z.string().trim().min(1).max(30),
  description: z.string().max(120).optional(), brand: z.string().max(80).optional(), supplier: z.string().max(160).optional(),
  image_url: z.union([z.url().startsWith("https://").max(255), z.literal("")]).optional(),
  cash_price: amount, credit_price: amount, allow_single_payment: z.boolean(), allow_installments: z.boolean(),
}).refine((v) => v.allow_single_payment || v.allow_installments, "Habilita alguna modalidad.")
  .superRefine((v, ctx) => {
    if (!amount.safeParse(v.cash_price).success || !amount.safeParse(v.credit_price).success) return;
    if (!decimal(v.cash_price).gt(0)) ctx.addIssue({ code: "custom", path: ["cash_price"], message: "El precio al contado debe ser mayor que cero." });
    if (decimal(v.credit_price).lt(v.cash_price)) ctx.addIssue({ code: "custom", path: ["credit_price"], message: "El precio de lista debe ser igual o mayor al contado." });
  });
export const saleSchema = z.object({
  id: z.uuid(), customer_id: z.uuid(), purchased_at: z.iso.datetime({ offset: true }),
  payment_mode: z.enum(["SINGLE", "INSTALLMENTS"]), down_payment: amount,
  installments_count: z.number().int().min(1).max(36),
  items: z.array(z.object({ product_id: z.uuid(), quantity: z.string().regex(/^\d{1,7}(\.\d{1,3})?$/) })).min(1).max(100),
});
export const paymentSchema = z.object({
  customer_id: z.uuid(), payment_date: z.iso.date(), amount,
  method: z.enum(["CASH", "CARD", "TRANSFER"]), reference: z.string().max(120).optional(), idempotency_key: z.uuid(),
});
export const statusSchema = z.object({ id: z.uuid(), active: z.boolean() });
export const capSchema = z.object({
  currency: z.enum(["PEN", "USD"]), valid_from: z.iso.date(), valid_until: z.iso.date(),
  max_compensatory_tea: rate, max_moratory_tea: rate,
  source_url: z.url().startsWith("https://"), source_reference: z.string().trim().min(1).max(160), published_at: z.iso.date().optional(),
}).refine((v) => v.valid_until > v.valid_from, "La vigencia final debe ser posterior a la inicial.")
  .superRefine((v, ctx) => {
    if (!rate.safeParse(v.max_compensatory_tea).success || !rate.safeParse(v.max_moratory_tea).success) return;
    if (!decimal(v.max_compensatory_tea).gt(0)) ctx.addIssue({ code: "custom", path: ["max_compensatory_tea"], message: "El máximo compensatorio debe ser mayor que cero." });
    if (!decimal(v.max_moratory_tea).eq(decimal(v.max_compensatory_tea).mul("0.15"))) ctx.addIssue({ code: "custom", path: ["max_moratory_tea"], message: "El máximo moratorio debe ser el 15 % del máximo compensatorio." });
  });
export const financialSchemas = {
  customer: customerSchema, product: productSchema, sale: saleSchema, payment: paymentSchema,
  customer_status: statusSchema, product_status: statusSchema, defaults: conditionsSchema,
  statements: z.object({}), rate_cap: capSchema,
};
export type CreditConditions = z.infer<typeof conditionsSchema>;

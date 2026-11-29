import { apiRequest } from "../../../lib/api-client";
import { annualEffective, decimal } from "../domain/finance";
import type { CreditConditions, CustomerSaveResult, MerchantService, Payment, Workspace } from "../domain/models";

export const merchantBackendMessage = "El guardado requiere las migraciones financieras y los topes de tasas vigentes en Supabase.";
export const merchantPersistenceAvailable = true;
const load = (storeId: string) => apiRequest<Workspace>(`/api/finance/workspace?storeId=${encodeURIComponent(storeId)}`);
const command = <T = { id: string }>(storeId: string, action: string, data: unknown) => apiRequest<T>(`/api/finance/${action}`, "POST", { storeId, data });

// Retain the same key/timestamp after ambiguous network failures, until full success.
const attempts = new Map<string, { id: string; purchasedAt: string }>();
function attempt(key: string) {
  let entry = attempts.get(key);
  if (!entry) { entry = { id: crypto.randomUUID(), purchasedAt: new Date().toISOString() }; attempts.set(key, entry); }
  return entry;
}
export const merchantService: MerchantService = {
  load,
  async saveCustomer(storeId, customer, id, account) {
    const previous = customer.conditions;
    const compChanged = previous && !annualEffective(previous.comp_rate_type, previous.comp_rate_value, Number(previous.comp_period_days), previous.comp_capitalization_days == null ? null : Number(previous.comp_capitalization_days)).mul(100).toDecimalPlaces(7).eq(decimal(customer.annualRate).toDecimalPlaces(7));
    const moraChanged = previous && !annualEffective(previous.mora_rate_type, previous.mora_rate_value, Number(previous.mora_period_days), previous.mora_capitalization_days == null ? null : Number(previous.mora_capitalization_days)).mul(100).toDecimalPlaces(7).eq(decimal(customer.annualLateRate).toDecimalPlaces(7));
    const conditions: CreditConditions = {
      currency: customer.currency ?? "PEN", credit_limit: customer.limit, max_installments: customer.maxInstallments,
      cutoff_day: customer.cutDay, cutoff_time: customer.cutoffTime ?? "23:59", payment_day: customer.payDay,
      comp_rate_type: previous?.comp_rate_type ?? "EFFECTIVE", comp_rate_value: previous?.comp_rate_value ?? decimal(customer.annualRate).div(100).toFixed(16),
      comp_period_days: Number(previous?.comp_period_days ?? 360), comp_capitalization_days: previous?.comp_capitalization_days == null ? null : Number(previous.comp_capitalization_days),
      mora_rate_type: previous?.mora_rate_type ?? "EFFECTIVE", mora_rate_value: previous?.mora_rate_value ?? decimal(customer.annualLateRate).div(100).toFixed(16),
      mora_period_days: Number(previous?.mora_period_days ?? 360), mora_capitalization_days: previous?.mora_capitalization_days == null ? null : Number(previous.mora_capitalization_days),
    };
    if (compChanged) Object.assign(conditions, { comp_rate_type: "EFFECTIVE", comp_rate_value: decimal(customer.annualRate).div(100).toFixed(16), comp_period_days: 360, comp_capitalization_days: null });
    if (moraChanged) Object.assign(conditions, { mora_rate_type: "EFFECTIVE", mora_rate_value: decimal(customer.annualLateRate).div(100).toFixed(16), mora_period_days: 360, mora_capitalization_days: null });
    const data = { ...(id ? { id } : {}), full_name: customer.name, document_type: "DNI", document_number: customer.document, phone: customer.phone, email: customer.email ?? "", conditions };
    return account
      ? apiRequest<CustomerSaveResult>("/api/customers", "POST", { storeId, data, ...account })
      : command(storeId, "customer", data);
  },
  async toggleCustomer(storeId, id) {
    const customer = (await load(storeId)).customers.find((item) => item.id === id);
    if (!customer) throw new Error("Cliente no encontrado.");
    await command(storeId, "customer_status", { id, active: !customer.active });
  },
  async saveProduct(storeId, product, id) {
    await command(storeId, "product", {
      ...(id ? { id } : {}), item_type: product.type, name: product.name, category: product.category, unit: product.unit,
      ...("code" in product && typeof product.code === "string" ? { code: product.code } : {}),
      cash_price: product.cashPrice, credit_price: product.creditPrice, allow_single_payment: product.single, allow_installments: product.installments,
      description: product.description ?? "", brand: product.brand ?? "", supplier: product.supplier ?? "", image_url: product.imageUrl ?? "",
    });
  },
  async toggleProduct(storeId, id) {
    const product = (await load(storeId)).products.find((item) => item.id === id);
    if (!product) throw new Error("Artículo no encontrado.");
    await command(storeId, "product_status", { id, active: !product.active });
  },
  async registerSale(storeId, input) {
    const key = JSON.stringify([storeId, "sale", input]); const entry = attempt(key);
    const { id } = await command(storeId, "sale", {
      id: entry.id, customer_id: input.customerId, purchased_at: input.purchasedAt ?? entry.purchasedAt,
      payment_mode: input.mode, down_payment: input.downPayment || "0", installments_count: input.mode === "SINGLE" ? 1 : input.installments,
      items: input.items.map((item) => ({ product_id: item.productId, quantity: String(item.quantity) })),
    });
    const sale = (await load(storeId)).sales.find((item) => item.id === id);
    if (!sale) throw new Error("La venta se registró pero no se pudo recuperar. Reintenta la misma operación.");
    attempts.delete(key); return sale;
  },
  async registerPayment(storeId, input) {
    const key = JSON.stringify([storeId, "payment", input]); const entry = attempt(key);
    const obligation = (await load(storeId)).obligations.find((item) => item.id === input.obligationId);
    if (!obligation) throw new Error("Obligación no encontrada.");
    const { id } = await command(storeId, "payment", { customer_id: obligation.customerId, payment_date: input.date, amount: input.amount,
      method: input.method, reference: input.reference, idempotency_key: entry.id });
    const payment = (await load(storeId)).payments.find((item: Payment) => item.id === id);
    if (!payment) throw new Error("El cobro se registró, pero no pudo recuperarse. Reintenta la misma operación sin cambiar sus datos.");
    attempts.delete(key); return payment;
  },
};

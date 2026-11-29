import { z } from "zod";
import { authService } from "@/modules/auth/application/auth-service";
import type { MerchantService, Workspace } from "../domain/models";
import { availableCredit, decimal, money, paymentGroup, simulateSale, today } from "../domain/finance";
import { createDemoWorkspace } from "./demo-workspace";

const amount = z.string().refine((value) => /^\d+(\.\d{1,2})?$/.test(value) && decimal(value).isFinite(), "Ingresa un importe válido con hasta dos decimales.");
const customerSchema = z.object({ name: z.string().trim().min(3, "Ingresa el nombre completo del cliente.").max(120, "El nombre admite hasta 120 caracteres."), document: z.string().regex(/^\d{8}$|^\d{11}$/, "El documento debe tener 8 u 11 dígitos."), phone: z.string().regex(/^\d{7,9}$/, "El teléfono debe tener entre 7 y 9 dígitos."), active: z.boolean(), limit: amount, maxInstallments: z.number().int().min(1, "Elige al menos una cuota.").max(36, "El máximo es 36 cuotas."), cutDay: z.number().int().min(1, "El día debe estar entre 1 y 31.").max(31, "El día debe estar entre 1 y 31."), payDay: z.number().int().min(1, "El día debe estar entre 1 y 31.").max(31, "El día debe estar entre 1 y 31."), annualRate: z.string().refine((value) => /^\d+(\.\d{1,7})?$/.test(value) && decimal(value).lte(1000)), annualLateRate: z.string().refine((value) => /^\d+(\.\d{1,7})?$/.test(value) && decimal(value).lte(1000)), note: z.string().trim().max(200) }).refine((value) => value.cutDay !== value.payDay, "El corte y el pago deben tener días diferentes.");
const productSchema = z.object({ name: z.string().trim().min(3, "Ingresa el nombre del artículo.").max(160), type: z.enum(["PRODUCT", "SERVICE"]), category: z.string().trim().min(2, "Ingresa una categoría.").max(60), unit: z.string().trim().min(2, "Ingresa una unidad de medida.").max(40), cashPrice: amount, creditPrice: amount, installments: z.boolean(), single: z.boolean(), active: z.boolean() }).refine((value) => decimal(value.cashPrice).gt(0) && decimal(value.creditPrice).gt(0), "Los precios deben ser mayores a cero.").refine((value) => value.single || value.installments, "Habilita al menos una modalidad de venta.");
const key = (storeId: string) => `finez.demo.merchant.v1.${storeId}`;

async function authorize(storeId: string) {
  const session = await authService.restoreSession();
  if (!session || session.user.role !== "STORE_ADMIN" || session.user.storeId !== storeId) throw new Error("Tu sesión no permite administrar este negocio. Vuelve a iniciar sesión.");
}
async function load(storeId: string): Promise<Workspace> {
  await authorize(storeId);
  const raw = localStorage.getItem(key(storeId));
  if (!raw) {
    const initial = createDemoWorkspace(storeId);
    localStorage.setItem(key(storeId), JSON.stringify(initial));
    return initial;
  }
  try {
    const data = JSON.parse(raw) as Workspace;
    if (data.version !== 1 || data.storeId !== storeId || ![data.customers, data.products, data.sales, data.obligations, data.payments].every(Array.isArray)) throw new Error();
    return data;
  } catch { throw new Error("No se pudieron leer los datos locales del negocio. No se han reemplazado tus registros."); }
}
function persist(data: Workspace) { localStorage.setItem(key(data.storeId), JSON.stringify(data)); }
function validationError(error: z.ZodError) { return new Error(error.issues[0]?.message === "Invalid input" ? "Revisa los datos ingresados." : error.issues[0]?.message || "Revisa los datos ingresados."); }

export const localMerchantService: MerchantService = {
  load,
  async saveCustomer(storeId, input, id) {
    const data = await load(storeId); const parsed = customerSchema.safeParse(input);
    if (!parsed.success) throw validationError(parsed.error);
    if (data.customers.some((item) => item.id !== id && item.document === parsed.data.document)) throw new Error("Ya existe un cliente con este documento en el negocio.");
    if (id && !data.customers.some((item) => item.id === id)) throw new Error("El cliente ya no está disponible.");
    const customer = { ...parsed.data, limit: money(parsed.data.limit), id: id ?? crypto.randomUUID() };
    data.customers = id ? data.customers.map((item) => item.id === id ? customer : item) : [...data.customers, customer]; persist(data);
  },
  async toggleCustomer(storeId, id) { const data = await load(storeId); const item = data.customers.find((customer) => customer.id === id); if (!item) throw new Error("Cliente no encontrado."); item.active = !item.active; persist(data); },
  async saveProduct(storeId, input, id) {
    const data = await load(storeId); const parsed = productSchema.safeParse(input); if (!parsed.success) throw validationError(parsed.error);
    const previous = data.products.find((item) => item.id === id); if (id && !previous) throw new Error("El artículo ya no está disponible.");
    const product = { ...parsed.data, cashPrice: money(parsed.data.cashPrice), creditPrice: money(parsed.data.creditPrice), id: id ?? crypto.randomUUID(), code: previous?.code ?? `${parsed.data.type === "PRODUCT" ? "PRD" : "SRV"}-${String(data.products.length + 1).padStart(5, "0")}` };
    data.products = id ? data.products.map((item) => item.id === id ? product : item) : [...data.products, product]; persist(data);
  },
  async toggleProduct(storeId, id) { const data = await load(storeId); const item = data.products.find((product) => product.id === id); if (!item) throw new Error("Artículo no encontrado."); item.active = !item.active; persist(data); },
  async registerSale(storeId, input) {
    const data = await load(storeId);
    const customer = data.customers.find((item) => item.id === input.customerId && item.active); if (!customer) throw new Error("Selecciona un cliente activo.");
    if (!z.iso.date().safeParse(input.date).success || input.date > today()) throw new Error("La fecha de compra debe ser válida y no puede ser futura.");
    if (!["SINGLE", "INSTALLMENTS"].includes(input.mode)) throw new Error("Selecciona una modalidad válida.");
    const items = input.items.map((line) => {
      const product = data.products.find((item) => item.id === line.productId && item.active);
      if (!product || (input.mode === "INSTALLMENTS" ? !product.installments : !product.single)) throw new Error("Hay artículos que no admiten la modalidad seleccionada o están inactivos.");
      return { productId: product.id, name: product.name, code: product.code, cashPrice: product.cashPrice, creditPrice: product.creditPrice, quantity: line.quantity };
    });
    const preview = simulateSale(customer, items, input.downPayment, input.mode, input.installments, input.date);
    if (decimal(preview.committed).gt(availableCredit(data, customer))) throw new Error("El capital a comprometer supera el crédito disponible del cliente.");
    const sale = { ...preview, id: crypto.randomUUID(), code: `VTA-${input.date.slice(0, 4)}-${String(data.sales.length + 1).padStart(3, "0")}`, customerId: customer.id };
    data.sales.push(sale);
    sale.schedule.forEach((row) => data.obligations.push({ id: crypto.randomUUID(), saleId: sale.id, customerId: customer.id, number: row.number, dueDate: row.dueDate, capital: row.capital, interest: row.interest, amount: row.amount, annualRate: sale.annualRate, annualLateRate: sale.annualLateRate, paid: false }));
    persist(data); return sale;
  },
  async registerPayment(storeId, input) {
    const data = await load(storeId);
    const selected = data.obligations.find((item) => item.id === input.obligationId && !item.paid); if (!selected) throw new Error("La obligación ya fue pagada o no está disponible.");
    if (!z.iso.date().safeParse(input.date).success || input.date > today() || input.date < selected.dueDate) throw new Error("Selecciona una fecha entre el vencimiento y hoy. Esta vista registra cobros ordinarios.");
    const latest = data.payments.filter((item) => item.customerId === selected.customerId).map((item) => item.date).sort().at(-1);
    if (latest && input.date < latest) throw new Error("No puedes registrar un pago anterior al último cobro del cliente.");
    const group = paymentGroup(data, selected, input.date);
    if (!amount.safeParse(input.amount).success || !decimal(input.amount).eq(group.amount)) throw new Error("El pago debe cubrir el total exigible. No se permiten pagos parciales ni excedentes.");
    if (!["CASH", "WALLET", "TRANSFER"].includes(input.method)) throw new Error("Selecciona un medio de pago válido.");
    if (!input.receipt.trim()) throw new Error("Ingresa el número de comprobante.");
    if (data.payments.some((item) => item.receipt.toLowerCase() === input.receipt.trim().toLowerCase())) throw new Error("Ya existe un cobro con ese comprobante.");
    const ids = group.rows.map((row) => row.obligation.id);
    data.obligations.forEach((item) => { if (ids.includes(item.id)) item.paid = true; });
    data.payments.push({ id: crypto.randomUUID(), customerId: selected.customerId, obligationIds: ids, date: input.date, amount: group.amount, capital: group.capital, interest: money(decimal(group.ordinaryInterest).plus(group.extraInterest)), lateInterest: group.lateInterest, method: input.method, receipt: input.receipt.trim(), reference: input.reference.trim() });
    persist(data);
  },
};

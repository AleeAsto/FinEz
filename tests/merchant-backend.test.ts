import { afterEach, expect, it, vi } from "vitest";
import { merchantService } from "../modules/merchant/application/merchant-service";
import { annualEffective, cycle, decimal } from "../modules/merchant/domain/finance";
import { conditionsSchema, paymentSchema, saleSchema } from "../modules/merchant/application/financial-validation";

const sid = "40000000-0000-4000-8000-000000000001";
afterEach(() => vi.unstubAllGlobals());
it("carga datos del backend sin sustituirlos por listas locales y propaga errores", async () => {
  const data = { version: 1, storeId: sid, customers: [{ id: "real" }], products: [], sales: [], obligations: [], payments: [] };
  const fetch = vi.fn().mockResolvedValueOnce(Response.json(data)).mockResolvedValueOnce(Response.json({ error: "Acceso denegado" }, { status: 403 }));
  vi.stubGlobal("fetch", fetch);
  expect(await merchantService.load(sid)).toEqual(data);
  expect(fetch).toHaveBeenCalledWith(`/api/finance/workspace?storeId=${sid}`, expect.objectContaining({ credentials: "same-origin", cache: "no-store" }));
  await expect(merchantService.load(sid)).rejects.toThrow("Acceso denegado");
});
it("conserva la clave de venta tras una respuesta de red ambigua", async () => {
  const requests: Record<string, unknown>[] = [];
  let id = ""; let first = true;
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    if (url.includes("workspace")) return Response.json({ sales: [{ id }] });
    const request = JSON.parse(String(init.body)); requests.push(request.data); id = request.data.id;
    if (first) { first = false; throw new Error("Conexión interrumpida"); }
    return Response.json({ id });
  }));
  const input = { customerId: "customer", date: "2026-09-15", mode: "SINGLE" as const, items: [{ productId: "product", quantity: 1 }], downPayment: "0", installments: 1 };
  await expect(merchantService.registerSale(sid, input)).rejects.toThrow("Conexión");
  await merchantService.registerSale(sid, input);
  expect(requests[0]).toEqual(requests[1]);
  expect(requests[0]).not.toHaveProperty("principal");
});
it("convierte nominal y efectiva sin perder precisión y rechaza capitalizaciones incompatibles", () => {
  expect(annualEffective("NOMINAL", "0.18", 360, 1).plus(1).pow(decimal(1).div(360)).minus(1).toFixed(20)).toBe("0.00050000000000000000");
  expect(annualEffective("EFFECTIVE", "0.24", 360, null).toFixed(7)).toBe("0.2400000");
  expect(() => annualEffective("NOMINAL", "0.18", 30, 360)).toThrow();
  expect(() => annualEffective("EFFECTIVE", "0.18", 360, 1)).toThrow();
});
it("incluye la compra exacta al corte y traslada la posterior por hora", () => {
  expect(cycle("2026-09-20", 20, 26, "15:00", "15:00").cutDate).toBe("2026-09-20");
  expect(cycle("2026-09-20", 20, 26, "15:01", "15:00").cutDate).toBe("2026-10-20");
});
it("valida las restricciones del informe en el transporte", () => {
  expect(conditionsSchema.safeParse({ cutoff_day: 31 }).success).toBe(false);
  expect(paymentSchema.safeParse({ customer_id: sid, payment_date: "2026-09-15", amount: "NaN", method: "CASH", idempotency_key: sid }).success).toBe(false);
  expect(paymentSchema.safeParse({ customer_id: sid, payment_date: "2026-09-15", amount: "12.001", method: "CASH", idempotency_key: sid }).success).toBe(false);
  expect(saleSchema.safeParse({ id: sid, customer_id: sid, purchased_at: "2026-09-15T12:00:00-05:00", payment_mode: "SINGLE", down_payment: "0", installments_count: 1, items: [{ product_id: sid, quantity: "1.0001" }] }).success).toBe(false);
});

it("recupera el recibo persistido y conserva idempotencia tras fallo de lectura", async () => {
  const commands: Record<string, unknown>[] = []; let reads = 0;
  const payment = { id: "persisted-payment", receipt: "P-server", amount: "100.00" };
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    if (url.includes("workspace")) {
      reads += 1;
      if (reads === 2) throw new Error("Lectura interrumpida");
      return Response.json({ obligations: [{ id: "obligation", customerId: "customer" }], payments: [payment] });
    }
    const { data } = JSON.parse(String(init.body)); commands.push(data); return Response.json({ id: payment.id });
  }));
  const input = { obligationId: "obligation", date: "2026-09-15", amount: "100.00", method: "CASH" as const, reference: "recibido" };
  await expect(merchantService.registerPayment(sid,input)).rejects.toThrow("Lectura interrumpida");
  expect(await merchantService.registerPayment(sid,input)).toEqual(payment);
  expect(commands[0]).toEqual(commands[1]);
  expect(commands[0]).not.toHaveProperty("receipt");
});

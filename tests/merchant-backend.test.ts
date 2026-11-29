import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { merchantBackendMessage, merchantService } from "../modules/merchant/application/merchant-service";
import { authService } from "../modules/auth/application/auth-service";
import type { AuthSession } from "../modules/auth/domain/auth";

vi.mock("../modules/auth/application/auth-service", () => ({ authService: { restoreSession: vi.fn() } }));

const store = { id: "business-real", commercialName: "Negocio autorizado", legalName: "", ruc: "", businessType: "Otro", phone: "999888777", address: "", currency: "PEN" as const, status: "ACTIVE" as const };
const session: AuthSession = {
  user: { id: "user-real", firstName: "Ana", lastName: "Prueba", email: "ana@example.test", role: "STORE_ADMIN", storeId: store.id },
  store, contexts: [{ id: "merchant:business-real", role: "STORE_ADMIN", store }], activeContextId: "merchant:business-real", expiresAt: 0,
};

beforeEach(() => { vi.mocked(authService.restoreSession).mockReset(); });
afterEach(() => vi.unstubAllGlobals());

it("muestra las vistas con listas vacías para el negocio autorizado sin guardar datos locales", async () => {
  const read = vi.fn(() => { throw new Error("El almacenamiento local no debe utilizarse."); });
  const write = vi.fn(() => { throw new Error("No se deben escribir datos locales."); });
  vi.stubGlobal("localStorage", { getItem: read, setItem: write });
  vi.mocked(authService.restoreSession).mockResolvedValue(session);
  const data = await merchantService.load(store.id);
  expect(data).toEqual({ version: 1, storeId: store.id, customers: [], products: [], sales: [], obligations: [], payments: [] });
  expect(read).not.toHaveBeenCalled();
  expect(write).not.toHaveBeenCalled();
});

it("no convierte errores del backend o accesos no autorizados en listas vacías", async () => {
  vi.mocked(authService.restoreSession).mockResolvedValue(null);
  await expect(merchantService.load(store.id)).rejects.toThrow("sesión");
  vi.mocked(authService.restoreSession).mockResolvedValue(session);
  await expect(merchantService.load("another-business")).rejects.toThrow("sesión");
  vi.mocked(authService.restoreSession).mockResolvedValue({ ...session, contexts: [{ ...session.contexts[0], role: "CUSTOMER" }] });
  await expect(merchantService.load(store.id)).rejects.toThrow("sesión");
  vi.mocked(authService.restoreSession).mockResolvedValue({ ...session, contexts: [{ ...session.contexts[0], store: { ...store, status: "INACTIVE" } }] });
  await expect(merchantService.load(store.id)).rejects.toThrow("sesión");
  vi.mocked(authService.restoreSession).mockRejectedValue(new Error("Supabase no disponible"));
  await expect(merchantService.load(store.id)).rejects.toThrow("Supabase no disponible");
});

it("rechaza escrituras mientras la persistencia no está implementada", async () => {
  await expect(merchantService.toggleCustomer("business-real", "customer-real")).rejects.toThrow(merchantBackendMessage);
  await expect(merchantService.toggleProduct("business-real", "product-real")).rejects.toThrow(merchantBackendMessage);
  await expect(merchantService.registerSale("business-real", { customerId: "customer-real", date: "2026-11-29", mode: "SINGLE", items: [], downPayment: "0", installments: 1 })).rejects.toThrow(merchantBackendMessage);
  await expect(merchantService.registerPayment("business-real", { obligationId: "obligation-real", date: "2026-11-29", amount: "100.00", method: "CASH", receipt: "test", reference: "" })).rejects.toThrow(merchantBackendMessage);
});

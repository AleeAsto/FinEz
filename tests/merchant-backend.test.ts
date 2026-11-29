import { afterEach, expect, it, vi } from "vitest";
import { merchantBackendMessage, merchantService } from "../modules/merchant/application/merchant-service";

afterEach(() => vi.unstubAllGlobals());

it("no abre un espacio local ni permite registrar datos cuando falta el backend del comerciante", async () => {
  const read = vi.fn(() => { throw new Error("El almacenamiento local no debe utilizarse."); });
  const write = vi.fn(() => { throw new Error("No se deben escribir datos locales."); });
  vi.stubGlobal("localStorage", { getItem: read, setItem: write });
  await expect(merchantService.load("business-real")).rejects.toThrow(merchantBackendMessage);
  await expect(merchantService.toggleCustomer("business-real", "customer-real")).rejects.toThrow(merchantBackendMessage);
  await expect(merchantService.toggleProduct("business-real", "product-real")).rejects.toThrow(merchantBackendMessage);
  await expect(merchantService.registerSale("business-real", { customerId: "customer-real", date: "2026-11-29", mode: "SINGLE", items: [], downPayment: "0", installments: 1 })).rejects.toThrow(merchantBackendMessage);
  await expect(merchantService.registerPayment("business-real", { obligationId: "obligation-real", date: "2026-11-29", amount: "100.00", method: "CASH", receipt: "test", reference: "" })).rejects.toThrow(merchantBackendMessage);
  expect(read).not.toHaveBeenCalled();
  expect(write).not.toHaveBeenCalled();
});

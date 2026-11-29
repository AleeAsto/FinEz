import type { MerchantService } from "../domain/models";
import { authService } from "../../auth/application/auth-service";

export const merchantBackendMessage = "El guardado de clientes, productos, ventas y cobros aún no está disponible. No se ha registrado ningún cambio.";
export const merchantPersistenceAvailable = false;

async function unavailable(): Promise<never> {
  throw new Error(merchantBackendMessage);
}

export const merchantService: MerchantService = {
  async load(storeId) {
    const session = await authService.restoreSession();
    const context = session?.contexts.find((item) => item.id === session.activeContextId);
    if (context?.role !== "STORE_ADMIN" || context.store?.id !== storeId || context.store.status !== "ACTIVE") {
      throw new Error("Tu sesión no permite administrar este negocio. Vuelve a iniciar sesión.");
    }
    return { version: 1, storeId, customers: [], products: [], sales: [], obligations: [], payments: [] };
  },
  saveCustomer: unavailable,
  toggleCustomer: unavailable,
  saveProduct: unavailable,
  toggleProduct: unavailable,
  registerSale: unavailable,
  registerPayment: unavailable,
};

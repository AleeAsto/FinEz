import type { MerchantService } from "../domain/models";

export const merchantBackendMessage = "Este módulo aún no está conectado a Supabase. Clientes, productos, ventas y cobros estarán disponibles cuando se implemente su persistencia real. Puedes usar Configuración y cambiar de negocio desde el menú.";

async function unavailable(): Promise<never> {
  throw new Error(merchantBackendMessage);
}

export const merchantService: MerchantService = {
  load: unavailable,
  saveCustomer: unavailable,
  toggleCustomer: unavailable,
  saveProduct: unavailable,
  toggleProduct: unavailable,
  registerSale: unavailable,
  registerPayment: unavailable,
};

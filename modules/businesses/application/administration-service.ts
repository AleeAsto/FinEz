import type { BusinessAdministrationService } from "../domain/administration";
import { apiRequest, registrationAttempt } from "@/lib/api-client";

const attempt = registrationAttempt();
export const businessAdministrationService: BusinessAdministrationService = {
  listRegistrations: () => apiRequest("/api/businesses"),
  registerStore: (input) => apiRequest("/api/businesses", "POST", { ...input, requestId: attempt(input) }),
  updateStore: (storeId, details) => apiRequest("/api/businesses", "PATCH", { storeId, details }),
  activateStore: (storeId) => apiRequest("/api/businesses", "PATCH", { storeId, enabled: true }),
  deactivateStore: (storeId) => apiRequest("/api/businesses", "PATCH", { storeId, enabled: false }),
};

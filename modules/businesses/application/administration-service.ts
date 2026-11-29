import type { BusinessAdministrationService } from "../domain/administration";
import { demoBusinessAdministrationService } from "@/modules/auth/infrastructure/demo-auth-service";

// Replace this adapter with the real administrative API alongside AuthService.
export const businessAdministrationService: BusinessAdministrationService = demoBusinessAdministrationService;

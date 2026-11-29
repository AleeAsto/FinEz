import type { MerchantService } from "../domain/models";
import { localMerchantService } from "../infrastructure/local-merchant-service";
export const merchantService: MerchantService = localMerchantService;

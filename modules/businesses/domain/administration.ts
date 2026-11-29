import type { RegistrationInput, StoreProfile } from "@/modules/auth/domain/auth";

export interface BusinessRegistration {
  store: StoreProfile;
  owner: { firstName: string; lastName: string; email: string };
  requestedAt: string | null;
  activatedAt: string | null;
  deactivatedAt?: string | null;
  updatedAt?: string | null;
}

export type BusinessUpdateInput = Omit<StoreProfile, "id" | "status">;

export interface BusinessAdministrationService {
  listRegistrations(): Promise<BusinessRegistration[]>;
  activateStore(storeId: string): Promise<void>;
  registerStore(input: RegistrationInput): Promise<void>;
  deactivateStore(storeId: string): Promise<void>;
  updateStore(storeId: string, input: BusinessUpdateInput): Promise<void>;
}

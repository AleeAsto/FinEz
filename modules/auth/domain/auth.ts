export type UserRole = "SYSTEM_ADMIN" | "STORE_ADMIN" | "CUSTOMER";

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: UserRole;
  storeId: string | null;
  customerId?: string;
}

export interface StoreProfile {
  id: string;
  commercialName: string;
  legalName: string;
  ruc: string;
  businessType: string;
  phone: string;
  address: string;
  currency: "PEN";
  status: "ACTIVE" | "PENDING_APPROVAL" | "INACTIVE";
}

export interface AuthSession {
  user: AuthUser;
  store: StoreProfile | null;
  expiresAt: number;
}

export interface LoginInput {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

export interface RegistrationInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  acceptedTerms: boolean;
  store: Omit<StoreProfile, "id" | "status">;
}

// Replace the adapter, not the forms, when the real API is available.
export interface AuthService {
  login(input: LoginInput): Promise<AuthSession>;
  register(input: RegistrationInput): Promise<{ email: string; status: "PENDING_APPROVAL" }>;
  restoreSession(): Promise<AuthSession | null>;
  logout(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
}

export const roleHome: Record<UserRole, string> = {
  SYSTEM_ADMIN: "/admin/negocios",
  STORE_ADMIN: "/negocio/inicio",
  CUSTOMER: "/portal",
};

export const roleLabel: Record<UserRole, string> = {
  SYSTEM_ADMIN: "Administrador global",
  STORE_ADMIN: "Administrador de negocio",
  CUSTOMER: "Cliente",
};

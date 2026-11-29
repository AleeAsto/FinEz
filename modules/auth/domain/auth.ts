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
  currency: "PEN" | "USD";
  status: "ACTIVE" | "PENDING_APPROVAL" | "INACTIVE";
}

export interface AuthSession {
  mustChangePassword?: boolean;
  user: AuthUser;
  store: StoreProfile | null;
  expiresAt: number;
  contexts: AccessContext[];
  activeContextId: string | null;
}

export interface AccessContext {
  id: string;
  role: UserRole;
  store: StoreProfile | null;
  customerId?: string;
}

export function sessionHome(session: AuthSession) {
  if (session.mustChangePassword) return "/cambiar-contrasena";
  return session.activeContextId ? roleHome[session.user.role] : "/acceso";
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

export interface AuthService {
  login(input: LoginInput): Promise<AuthSession>;
  register(input: RegistrationInput): Promise<{ email: string; status: "PENDING_APPROVAL" }>;
  restoreSession(): Promise<AuthSession | null>;
  logout(): Promise<void>;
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

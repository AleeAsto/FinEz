import { z } from "zod";
import type { AuthUser, StoreProfile as RealStoreProfile } from "../domain/auth";
import { loginSchema, personalSchema, storeSchema } from "../application/validation";
import type { BusinessAdministrationService } from "@/modules/businesses/domain/administration";

type StoreProfile = Omit<RealStoreProfile, "currency"> & { currency: "PEN" };
interface AuthSession { user: AuthUser; store: StoreProfile | null; expiresAt: number }
interface AuthService {
  login(input: import("../domain/auth").LoginInput): Promise<AuthSession>;
  register(input: import("../domain/auth").RegistrationInput): Promise<{ email: string; status: "PENDING_APPROVAL" }>;
  restoreSession(): Promise<AuthSession | null>;
  logout(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
}
const SESSION_KEY = "finez.demo.session.v1";
const ACCOUNTS_KEY = "finez.demo.registrations.v1";
const DEMO_STORE_KEY = "finez.demo.primary-business.v1";
export const DEMO_PASSWORD = "FinEz2026!";
export const demoAccounts = [
  { email: "admin@finez.demo", identifier: "admin@finez.demo", role: "SYSTEM_ADMIN", name: "Soporte FinEz" },
  { email: "comercio@finez.demo", identifier: "20608945231", role: "STORE_ADMIN", name: "Carlos Mendoza" },
  { email: "cliente@finez.demo", identifier: "45892104", role: "CUSTOMER", name: "Juan Pérez" },
] as const;

const demoStore: StoreProfile = { id: "store-demo", commercialName: "Bodega Don José", legalName: "", ruc: "20608945231", businessType: "Bodega / Abarrotes", phone: "987654321", address: "Lima Cercado, Jirón Quilca 420", currency: "PEN", status: "ACTIVE" };
const storeValidator = z.object({ id: z.string(), commercialName: z.string(), legalName: z.string(), ruc: z.string(), businessType: z.string(), phone: z.string(), address: z.string(), currency: z.literal("PEN"), status: z.enum(["ACTIVE", "PENDING_APPROVAL", "INACTIVE"]) });
const userValidator = z.object({ id: z.string(), firstName: z.string(), lastName: z.string(), email: z.email(), phone: z.string().optional(), role: z.enum(["SYSTEM_ADMIN", "STORE_ADMIN", "CUSTOMER"]), storeId: z.string().nullable(), customerId: z.string().optional() });
const sessionValidator = z.object({ user: userValidator, store: storeValidator.nullable(), expiresAt: z.number() }).refine(({ user, store }) => user.role === "SYSTEM_ADMIN" ? user.storeId === null && store === null : !!store && store.status === "ACTIVE" && store.id === user.storeId && (user.role !== "CUSTOMER" || !!user.customerId));
const auditFields = { activatedAt: z.string().optional(), activatedBy: z.string().optional(), deactivatedAt: z.string().optional(), deactivatedBy: z.string().optional(), updatedAt: z.string().optional() };
const registrationValidator = z.object({ user: userValidator, store: storeValidator, salt: z.string(), verifier: z.string(), acceptedTermsAt: z.string(), ...auditFields });
const demoStoreRecordValidator = z.object({ store: storeValidator, ...auditFields });
type DemoRegistration = z.infer<typeof registrationValidator>;

function readDemoStore(): z.infer<typeof demoStoreRecordValidator> {
  const raw = localStorage.getItem(DEMO_STORE_KEY);
  if (!raw) return { store: demoStore };
  const record = demoStoreRecordValidator.parse(JSON.parse(raw));
  if (record.store.id !== demoStore.id) throw new Error("El negocio de demostración no es válido.");
  return record;
}

function readRegistrations(): DemoRegistration[] {
  const raw = localStorage.getItem(ACCOUNTS_KEY);
  if (!raw) return [];
  try { return z.array(registrationValidator).parse(JSON.parse(raw)); }
  catch { throw new Error("No se pudieron leer las solicitudes locales. Revisa los datos de este navegador."); }
}

// Demo-only verifier. Production credentials, sessions and role checks belong on the server.
async function verifier(password: string, salt: string) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: new TextEncoder().encode(salt), iterations: 120000, hash: "SHA-256" }, material, 256);
  return Array.from(new Uint8Array(bits), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function saveSession(user: AuthUser, store: StoreProfile | null, rememberMe: boolean): AuthSession {
  const session: AuthSession = { user, store, expiresAt: Date.now() + (rememberMe ? 7 * 24 : 8) * 60 * 60 * 1000 };
  localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY);
  (rememberMe ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export const demoAuthService: AuthService = {
  async login(input) {
    const data = loginSchema.parse(input);
    const identifier = data.identifier.toLowerCase();
    const demo = demoAccounts.find((account) => account.email === identifier || (account.role === "STORE_ADMIN" ? !!readDemoStore().store.ruc && readDemoStore().store.ruc === identifier : account.identifier === identifier));
    if (demo && data.password === DEMO_PASSWORD) {
      const system = demo.role === "SYSTEM_ADMIN";
      const store = system ? null : readDemoStore().store;
      if (store && store.status !== "ACTIVE") throw new Error("Este negocio está inactivo. Contacta al administrador global.");
      return saveSession({ id: `user-${demo.role}`, firstName: demo.name.split(" ")[0], lastName: demo.name.split(" ").slice(1).join(" "), email: demo.email, role: demo.role, storeId: system ? null : demoStore.id, ...(demo.role === "CUSTOMER" ? { customerId: "customer-demo" } : {}) }, store, data.rememberMe);
    }
    const account = readRegistrations().find((item) => item.user.email === identifier || (!!item.store.ruc && item.store.ruc === identifier));
    if (!account || await verifier(data.password, account.salt) !== account.verifier) throw new Error("El usuario o la contraseña no son correctos.");
    if (account.store.status === "INACTIVE") throw new Error("Este negocio está inactivo. Contacta al administrador global.");
    if (account.store.status !== "ACTIVE") throw new Error("Tu solicitud está pendiente de activación por el administrador global. En esta demostración, ingresa con admin@finez.demo y activa el negocio desde Negocios registrados.");
    return saveSession(account.user, account.store, data.rememberMe);
  },
  async register(input) {
    const personal = personalSchema.parse({ ...input, confirmPassword: input.password });
    const storeData = storeSchema.parse(input.store);
    const accounts = readRegistrations();
    if (demoAccounts.some((a) => a.email === personal.email) || accounts.some((a) => a.user.email === personal.email)) throw new Error("Ya existe una cuenta con este correo electrónico.");
    if (storeData.ruc && (storeData.ruc === readDemoStore().store.ruc || accounts.some((a) => a.store.ruc === storeData.ruc))) throw new Error("Ya existe una solicitud o negocio con este RUC.");
    const storeId = crypto.randomUUID();
    const salt = crypto.randomUUID();
    const account: DemoRegistration = {
      user: { id: crypto.randomUUID(), firstName: personal.firstName, lastName: personal.lastName, email: personal.email, phone: personal.phone, role: "STORE_ADMIN", storeId },
      store: { ...storeData, id: storeId, status: "PENDING_APPROVAL" }, salt,
      verifier: await verifier(personal.password, salt), acceptedTermsAt: new Date().toISOString(),
    };
    // Role is fixed by the use case; public registration cannot request SYSTEM_ADMIN.
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, account]));
    return { email: account.user.email, status: "PENDING_APPROVAL" };
  },
  async restoreSession() {
    for (const storage of [sessionStorage, localStorage]) {
      const raw = storage.getItem(SESSION_KEY);
      if (!raw) continue;
      try {
        const parsed = sessionValidator.safeParse(JSON.parse(raw));
        if (parsed.success && parsed.data.expiresAt > Date.now()) {
          if (parsed.data.user.role === "SYSTEM_ADMIN") return parsed.data;
          const current = parsed.data.user.storeId === demoStore.id ? readDemoStore().store : readRegistrations().find((item) => item.user.id === parsed.data.user.id && item.store.id === parsed.data.user.storeId)?.store;
          if (current?.status === "ACTIVE") return { ...parsed.data, store: current };
        }
      } catch { /* Invalid demo data is discarded. */ }
      storage.removeItem(SESSION_KEY);
    }
    return null;
  },
  async logout() { localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY); },
  async requestPasswordReset(email) {
    z.email().parse(email);
    throw new Error("El envío de recuperación estará disponible cuando se conecte el servicio de correo. No se ha enviado ningún mensaje.");
  },
};

async function requireSystemAdmin() {
  const session = await demoAuthService.restoreSession();
  if (!session || session.user.role !== "SYSTEM_ADMIN") throw new Error("Solo el administrador global puede revisar y activar negocios.");
  return session.user;
}

export const demoBusinessAdministrationService: BusinessAdministrationService = {
  async listRegistrations() {
    await requireSystemAdmin();
    const demoRecord = readDemoStore();
    return [
      { store: demoRecord.store, owner: { firstName: "Carlos", lastName: "Mendoza", email: "comercio@finez.demo" }, requestedAt: null, activatedAt: demoRecord.activatedAt ?? null, deactivatedAt: demoRecord.deactivatedAt ?? null, updatedAt: demoRecord.updatedAt ?? null },
      ...readRegistrations().map(({ store, user, acceptedTermsAt, activatedAt, deactivatedAt, updatedAt }) => ({
        store, owner: { firstName: user.firstName, lastName: user.lastName, email: user.email },
        requestedAt: acceptedTermsAt, activatedAt: activatedAt ?? null, deactivatedAt: deactivatedAt ?? null, updatedAt: updatedAt ?? null,
      })),
    ];
  },
  async activateStore(storeId) {
    const admin = await requireSystemAdmin();
    if (storeId === demoStore.id) {
      const record = readDemoStore();
      localStorage.setItem(DEMO_STORE_KEY, JSON.stringify({ ...record, store: { ...record.store, status: "ACTIVE" }, activatedAt: new Date().toISOString(), activatedBy: admin.id }));
      return;
    }
    const accounts = readRegistrations();
    const account = accounts.find((item) => item.store.id === storeId);
    if (!account) throw new Error("La solicitud ya no está disponible. Actualiza la lista e inténtalo nuevamente.");
    if (account.store.status === "ACTIVE") return;
    account.store.status = "ACTIVE";
    account.activatedAt = new Date().toISOString();
    account.activatedBy = admin.id;
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  },
  async registerStore(input) {
    await requireSystemAdmin();
    if (!input.store.ruc.trim()) throw new Error("Ingresa el RUC del establecimiento.");
    await demoAuthService.register(input);
    const account = readRegistrations().find((item) => item.user.email === input.email.trim().toLowerCase());
    if (!account) throw new Error("No se encontró el registro creado. Actualiza la lista para revisar su estado.");
    await demoBusinessAdministrationService.activateStore(account.store.id);
  },
  async deactivateStore(storeId) {
    const admin = await requireSystemAdmin();
    const now = new Date().toISOString();
    if (storeId === demoStore.id) {
      const record = readDemoStore();
      if (record.store.status !== "ACTIVE") throw new Error("Solo se puede desactivar un negocio activo.");
      localStorage.setItem(DEMO_STORE_KEY, JSON.stringify({ ...record, store: { ...record.store, status: "INACTIVE" }, deactivatedAt: now, deactivatedBy: admin.id }));
      return;
    }
    const accounts = readRegistrations();
    const account = accounts.find((item) => item.store.id === storeId);
    if (!account) throw new Error("El negocio ya no está disponible. Actualiza la lista.");
    if (account.store.status !== "ACTIVE") throw new Error("Solo se puede desactivar un negocio activo.");
    account.store.status = "INACTIVE"; account.deactivatedAt = now; account.deactivatedBy = admin.id;
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  },
  async updateStore(storeId, input) {
    await requireSystemAdmin();
    const data = storeSchema.parse(input);
    const accounts = readRegistrations();
    const demoRecord = readDemoStore();
    if (data.ruc && ((storeId !== demoStore.id && data.ruc === demoRecord.store.ruc) || accounts.some((item) => item.store.id !== storeId && item.store.ruc === data.ruc))) throw new Error("Ya existe un negocio con este RUC.");
    const now = new Date().toISOString();
    if (storeId === demoStore.id) {
      localStorage.setItem(DEMO_STORE_KEY, JSON.stringify({ ...demoRecord, store: { ...demoRecord.store, ...data }, updatedAt: now }));
      return;
    }
    const account = accounts.find((item) => item.store.id === storeId);
    if (!account) throw new Error("El negocio ya no está disponible. Actualiza la lista.");
    account.store = { ...account.store, ...data }; account.updatedAt = now;
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  },
};

import { z } from "zod";
import type { AuthService, AuthSession, AuthUser, StoreProfile } from "../domain/auth";
import { loginSchema, personalSchema, storeSchema } from "../application/validation";

const SESSION_KEY = "finez.demo.session.v1";
const ACCOUNTS_KEY = "finez.demo.registrations.v1";
export const DEMO_PASSWORD = "FinEz2026!";
export const demoAccounts = [
  { email: "admin@finez.demo", identifier: "admin@finez.demo", role: "SYSTEM_ADMIN", name: "Soporte FinEz" },
  { email: "comercio@finez.demo", identifier: "20608945231", role: "STORE_ADMIN", name: "Carlos Mendoza" },
  { email: "cliente@finez.demo", identifier: "45892104", role: "CUSTOMER", name: "Juan Pérez" },
] as const;

const demoStore: StoreProfile = { id: "store-demo", commercialName: "Bodega Don José", legalName: "", ruc: "20608945231", businessType: "Bodega / Abarrotes", phone: "987654321", address: "", currency: "PEN", status: "ACTIVE" };
const storeValidator = z.object({ id: z.string(), commercialName: z.string(), legalName: z.string(), ruc: z.string(), businessType: z.string(), phone: z.string(), address: z.string(), currency: z.literal("PEN"), status: z.enum(["ACTIVE", "PENDING_APPROVAL"]) });
const userValidator = z.object({ id: z.string(), firstName: z.string(), lastName: z.string(), email: z.email(), phone: z.string().optional(), role: z.enum(["SYSTEM_ADMIN", "STORE_ADMIN", "CUSTOMER"]), storeId: z.string().nullable(), customerId: z.string().optional() });
const sessionValidator = z.object({ user: userValidator, store: storeValidator.nullable(), expiresAt: z.number() }).refine(({ user, store }) => user.role === "SYSTEM_ADMIN" ? user.storeId === null && store === null : !!store && store.status === "ACTIVE" && store.id === user.storeId && (user.role !== "CUSTOMER" || !!user.customerId));
const registrationValidator = z.object({ user: userValidator, store: storeValidator, salt: z.string(), verifier: z.string(), acceptedTermsAt: z.string() });
type DemoRegistration = z.infer<typeof registrationValidator>;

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
    const demo = demoAccounts.find((account) => account.email === identifier || account.identifier === identifier);
    if (demo && data.password === DEMO_PASSWORD) {
      const system = demo.role === "SYSTEM_ADMIN";
      return saveSession({ id: `user-${demo.role}`, firstName: demo.name.split(" ")[0], lastName: demo.name.split(" ").slice(1).join(" "), email: demo.email, role: demo.role, storeId: system ? null : demoStore.id, ...(demo.role === "CUSTOMER" ? { customerId: "customer-demo" } : {}) }, system ? null : demoStore, data.rememberMe);
    }
    const account = readRegistrations().find((item) => item.user.email === identifier || (!!item.store.ruc && item.store.ruc === identifier));
    if (!account || await verifier(data.password, account.salt) !== account.verifier) throw new Error("El usuario o la contraseña no son correctos.");
    if (account.store.status !== "ACTIVE") throw new Error("Tu solicitud está pendiente de activación por el administrador global. Puedes explorar la aplicación con las cuentas de demostración.");
    return saveSession(account.user, account.store, data.rememberMe);
  },
  async register(input) {
    const personal = personalSchema.parse({ ...input, confirmPassword: input.password });
    const storeData = storeSchema.parse(input.store);
    const accounts = readRegistrations();
    if (demoAccounts.some((a) => a.email === personal.email) || accounts.some((a) => a.user.email === personal.email)) throw new Error("Ya existe una cuenta con este correo electrónico.");
    if (storeData.ruc && (storeData.ruc === demoStore.ruc || accounts.some((a) => a.store.ruc === storeData.ruc))) throw new Error("Ya existe una solicitud o negocio con este RUC.");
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
        if (parsed.success && parsed.data.expiresAt > Date.now()) return parsed.data;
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

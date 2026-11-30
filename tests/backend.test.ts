import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { checkOrigin, checkDatabase, failure } from "../lib/http";
import { loginSchema, registrationSchema, profileSchema, changePasswordSchema, storeSchema } from "../modules/auth/application/validation";
import { loginError } from "../modules/auth/application/login-error";

describe("fronteras HTTP y contratos de autenticación", () => {
  it("exige un RUC de once dígitos al registrar y editar establecimientos", () => {
    const store = { commercialName: "Mi negocio", legalName: "", businessType: "Otro", phone: "987654321", address: "", currency: "PEN" };
    for (const ruc of [undefined, null, "", "   ", "1234567890", "123456789012", "2060894523A"]) {
      expect(storeSchema.safeParse({ ...store, ruc }).success).toBe(false);
      expect(storeSchema.omit({ currency: true }).safeParse({ ...store, ruc }).success).toBe(false);
    }
    expect(storeSchema.parse({ ...store, ruc: " 20608945231 " }).ruc).toBe("20608945231");
  });
  it("distingue credenciales inválidas de problemas del servicio y límites de intentos", () => {
    expect(loginError({ code: "invalid_credentials", status: 400 }).status).toBe(401);
    expect(loginError({ code: "email_not_confirmed", status: 400 }).message).toContain("Confirma tu correo");
    expect(loginError({ code: "unexpected_failure", status: 500 }).status).toBe(503);
    expect(loginError({ code: "unexpected_failure", status: 500 }).message).not.toContain("contraseña no");
    expect(loginError({ status: 429 }).status).toBe(429);
    expect(loginError({ code: "user_banned", status: 403 }).status).toBe(403);
  });
  it("rechaza credenciales de documento sin un correo Auth verificado", () => {
    expect(loginSchema.safeParse({ identifier: "45892104", password: "irrelevant", rememberMe: false }).success).toBe(false);
    expect(loginSchema.parse({ identifier: " PERSONA@EXAMPLE.TEST ", password: "irrelevant", rememberMe: false }).identifier).toBe("persona@example.test");
  });
  it("rechaza CSRF antes de acceder al backend", () => {
    expect(() => checkOrigin(new NextRequest("http://localhost:3000/api/auth/logout", { method: "POST", headers: { origin: "https://attacker.example" } }))).toThrow("Origen");
    expect(() => checkOrigin(new NextRequest("http://localhost:3000/api/auth/logout", { method: "POST" }))).toThrow("Origen");
    expect(() => checkOrigin(new NextRequest("http://localhost:3000/api/auth/logout", { method: "POST", headers: { origin: "http://localhost:3000" } }))).not.toThrow();
  });
  it("no propaga detalles de PostgreSQL ni secretos en errores", async () => {
    const response = failure(new Error("sensitive backend detail"));
    expect(response.status).toBe(503);
    expect(JSON.stringify(await response.json())).not.toContain("sensitive");
    expect(() => checkDatabase({ code: "23505", message: "private constraint contents" })).toThrow("RUC");
    expect(() => checkDatabase({ code: "42501", message: "private policy contents" })).toThrow("autorización");
  });
  it("identifica una clave API rechazada sin confundirla con tasas o credenciales del cliente", () => {
    expect(() => checkDatabase({ message: "Invalid API key" })).toThrow("clave API inválida");
    try { checkDatabase({ message: "Invalid API key" }); }
    catch (error) { expect(error).toHaveProperty("status", 503); }
  });
  it("el registro no acepta roles privilegiados como parte del contrato", () => {
    const data = registrationSchema.parse({ firstName: "Ana", lastName: "Pérez", email: "ana@example.test", phone: "", password: "Testing123!", acceptedTerms: true,
      requestId: "20000000-0000-4000-8000-000000000001", role: "SYSTEM_ADMIN", is_global_admin: true,
      store: { commercialName: "Mi negocio", legalName: "", ruc: "20608945231", businessType: "Otro", phone: "987654321", address: "", currency: "PEN", status: "ACTIVE" },
    });
    expect(data).not.toHaveProperty("role");
    expect(data).not.toHaveProperty("is_global_admin");
    expect(data.store).not.toHaveProperty("status");
  });
});

it("perfil propio no transporta privilegios y el cambio exige una contraseña diferente y confirmada", () => {
  expect(profileSchema.parse({ firstName: "Ana", lastName: "Pérez", phone: "987654321", is_global_admin: true, status: "INACTIVE", userId: "other" })).toEqual({ firstName: "Ana", lastName: "Pérez", phone: "987654321" });
  expect(changePasswordSchema.safeParse({ currentPassword: "Testing123!", password: "Testing123!", confirmPassword: "Testing123!" }).success).toBe(false);
  expect(changePasswordSchema.safeParse({ currentPassword: "Testing123!", password: "Testing456!", confirmPassword: "different" }).success).toBe(false);
});

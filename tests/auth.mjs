import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const baseURL = process.env.BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || "msedge" });
const context = await browser.newContext({ viewport: { width: 1280, height: 1024 } });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const screenshot = async (name) => {
  if (!process.env.SCREENSHOT_DIR) return;
  fs.mkdirSync(process.env.SCREENSHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, name), fullPage: true, animations: "disabled" });
};
async function login(identifier, remember = false) {
  await page.getByLabel("Correo electrónico o DNI / RUC").and(page.locator("input")).fill(identifier);
  await page.locator('input[name="password"]:visible').fill("FinEz2026!");
  await page.getByRole("checkbox").setChecked(remember);
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
}
async function logout() {
  await page.getByRole("button", { name: "Cerrar sesión", exact: true }).first().click();
  await page.waitForURL("**/login");
  await page.getByRole("heading", { name: "Inicia sesión en FinEz" }).waitFor();
}
async function checkFieldHelp(scope = page) {
  const fields = await scope.locator("input:visible, select:visible").evaluateAll((nodes) => nodes.map((node) => {
    const hintId = `${node.id}-hint`;
    const hint = document.getElementById(hintId);
    return { id: node.id, linked: (node.getAttribute("aria-describedby") || "").split(" ").includes(hintId), tooltip: hint?.getAttribute("role") === "tooltip", text: hint?.textContent?.trim() };
  }));
  assert.ok(fields.length > 0);
  for (const field of fields) {
    assert.ok(field.linked && field.tooltip && field.text, `Ayuda ausente o inaccesible: ${field.id}`);
    const trigger = scope.locator(`button.auth-help-trigger[aria-describedby="${field.id}-hint"]`);
    const tooltip = page.locator(`[id="${field.id}-hint"]`);
    await trigger.hover();
    await tooltip.waitFor({ state: "visible" });
    await page.keyboard.press("Escape");
    await tooltip.waitFor({ state: "hidden" });
  }
}
try {
  await page.goto(baseURL);
  await page.waitForURL("**/login");
  await page.getByRole("heading", { name: "Inicia sesión en FinEz" }).waitFor();
  await checkFieldHelp();
  await page.getByRole("button", { name: "Ayuda sobre contraseña", exact: true }).focus();
  await page.locator("#login-password-hint").waitFor({ state: "visible" });
  await page.keyboard.press("Escape");
  await page.locator("#login-password-hint").waitFor({ state: "hidden" });
  await screenshot("auth-login-desktop.png");
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  assert.equal(await page.locator("#login-identifier").getAttribute("aria-invalid"), "true");
  await checkFieldHelp();
  assert.ok((await page.locator("#login-identifier").getAttribute("aria-describedby")).includes("login-identifier-error"));
  await page.getByLabel("Correo electrónico o DNI / RUC").and(page.locator("input")).fill("admin@finez.demo");
  await page.locator('input[name="password"]:visible').fill("incorrecta");
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "no son correctos" }).waitFor();
  await page.getByRole("button", { name: "Mostrar contraseña", exact: true }).click();
  assert.equal(await page.locator('input[name="password"]:visible').getAttribute("type"), "text");
  await page.getByRole("button", { name: "Ocultar contraseña", exact: true }).click();
  await page.getByRole("button", { name: "¿Olvidaste tu contraseña?" }).click();
  await checkFieldHelp(page.getByRole("dialog"));
  await page.locator("#recovery-email").fill("demo@example.com");
  await page.getByRole("button", { name: "Solicitar recuperación" }).click();
  await page.getByRole("status").filter({ hasText: "No se ha enviado" }).waitFor();
  await page.getByRole("button", { name: "Cerrar diálogo" }).click();

  for (const [identifier, destination, title] of [["admin@finez.demo", "/admin/negocios", "Negocios registrados"], ["20608945231", "/negocio/inicio", "Dashboard General"], ["45892104", "/portal", "Mi cuenta"]]) {
    await login(identifier, identifier === "admin@finez.demo");
    await page.waitForURL(`**${destination}`);
    await page.getByRole("heading", { name: title, exact: true }).waitFor();
    await page.reload();
    await page.getByRole("heading", { name: title, exact: true }).waitFor();
    await page.goto(`${baseURL}${destination === "/admin/negocios" ? "/portal" : "/admin/negocios"}`);
    await page.waitForURL(`**${destination}`);
    assert.equal(await page.evaluate(() => !!localStorage.getItem("finez.demo.session.v1")), identifier === "admin@finez.demo");
    await logout();
    assert.equal(await page.evaluate(() => !!localStorage.getItem("finez.demo.session.v1") || !!sessionStorage.getItem("finez.demo.session.v1")), false);
  }
  await page.goto(`${baseURL}/negocio/clientes`);
  await page.waitForURL("**/login");
  await page.getByRole("link", { name: /Crear cuenta de administrador/ }).click();
  await page.getByRole("heading", { name: "Crea tu cuenta en FinEz" }).waitFor();
  await checkFieldHelp();
  await screenshot("auth-register-personal-desktop.png");
  await page.getByRole("button", { name: "Continuar al paso 2" }).click();
  assert.equal(await page.locator("#firstName").getAttribute("aria-invalid"), "true");
  await page.getByLabel("Nombres", { exact: false }).and(page.locator("input")).fill("Lucía");
  await page.getByLabel("Apellidos completos").and(page.locator("input")).fill("Torres Pérez");
  const email = `lucia.${Date.now()}@example.com`;
  await page.locator("#email:visible").fill(email);
  await page.locator('input[name="password"]:visible').fill("FinEz2026!");
  await page.locator("#confirmPassword:visible").fill("OtraClave1");
  await page.getByLabel("Acepto las condiciones").and(page.locator("input")).check();
  await page.getByRole("button", { name: "Continuar al paso 2" }).click();
  await page.getByText("Las contraseñas no coinciden.", { exact: true }).waitFor();
  await page.locator("#confirmPassword:visible").fill("FinEz2026!");
  await page.getByRole("button", { name: "Continuar al paso 2" }).click();
  await page.getByRole("heading", { name: "Registra tu primer negocio" }).waitFor();
  await checkFieldHelp();
  await page.getByRole("button", { name: "Volver al paso 1" }).click();
  assert.equal(await page.locator("#firstName").inputValue(), "Lucía");
  await page.getByRole("button", { name: "Continuar al paso 2" }).click();
  await screenshot("auth-register-business-desktop.png");
  await page.getByRole("button", { name: "Finalizar registro", exact: true }).click();
  assert.equal(await page.locator("#commercialName").getAttribute("aria-invalid"), "true");
  await checkFieldHelp();
  await page.getByLabel("Nombre comercial").and(page.locator("input")).fill("Panadería de Lucía");
  await page.getByLabel("Giro comercial").and(page.locator("select")).selectOption("Panadería");
  await page.getByLabel("Teléfono del negocio").and(page.locator("input")).fill("987654321");
  await page.getByRole("button", { name: "Finalizar registro", exact: true }).click();
  await page.getByRole("heading", { name: "Tu negocio está un paso más cerca" }).waitFor();
  const saved = await page.evaluate(() => localStorage.getItem("finez.demo.registrations.v1"));
  assert.ok(!saved.includes("FinEz2026!"));
  const account = JSON.parse(saved).at(-1);
  assert.equal(account.user.role, "STORE_ADMIN");
  assert.equal(account.user.storeId, account.store.id);
  assert.equal(account.store.status, "PENDING_APPROVAL");
  await page.getByRole("link", { name: "Volver al inicio de sesión" }).click();
  await login(email);
  await page.getByRole("alert").filter({ hasText: "pendiente de activación" }).waitFor();
  await page.reload();
  await login(email);
  await page.getByRole("alert").filter({ hasText: "pendiente de activación" }).waitFor();

  // An administrator can activate the same persisted registration, then its owner can sign in.
  await login("admin@finez.demo");
  await page.waitForURL("**/admin/negocios");
  const business = page.getByRole("row", { name: "Negocio Panadería de Lucía" });
  await business.getByText(email, { exact: true }).waitFor();
  await page.getByLabel("Estado del negocio").selectOption("PENDING_APPROVAL");
  await page.getByRole("button", { name: "Filtrar", exact: true }).click();
  await business.getByRole("button", { name: "Activar negocio", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "ya puede iniciar sesión" }).waitFor();
  await page.getByLabel("Estado del negocio").selectOption("ACTIVE");
  await page.getByRole("button", { name: "Filtrar", exact: true }).click();
  await business.getByText("Activo", { exact: true }).waitFor();
  await screenshot("auth-business-activation-desktop.png");
  await page.reload();
  await page.getByRole("row", { name: "Negocio Panadería de Lucía" }).getByText("Activo", { exact: true }).waitFor();
  await logout();
  await login(email);
  await page.waitForURL("**/negocio/inicio");
  await page.getByRole("heading", { name: "Dashboard General", exact: true }).waitFor();
  await page.getByRole("banner").getByText("Panadería de Lucía", { exact: true }).waitFor();
  await page.getByRole("banner").getByText("Lucía Torres Pérez", { exact: true }).waitFor();
  await page.reload();
  await page.getByRole("heading", { name: "Dashboard General", exact: true }).waitFor();
  const activated = JSON.parse(await page.evaluate(() => localStorage.getItem("finez.demo.registrations.v1"))).at(-1);
  assert.equal(activated.store.status, "ACTIVE");
  assert.equal(activated.verifier, account.verifier);
  assert.equal(activated.activatedBy, "user-SYSTEM_ADMIN");
  await logout();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/login`);
  await page.getByRole("heading", { name: "Inicia sesión en FinEz" }).waitFor();
  await screenshot("auth-login-mobile.png");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.goto(`${baseURL}/registro`);
  await page.getByRole("heading", { name: "Crea tu cuenta en FinEz" }).waitFor();
  await checkFieldHelp();
  await screenshot("auth-register-mobile.png");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  const touchContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    const touchPage = await touchContext.newPage();
    await touchPage.goto(`${baseURL}/login`);
    const help = touchPage.getByRole("button", { name: "Ayuda sobre contraseña", exact: true });
    await help.tap();
    const tooltip = touchPage.locator("#login-password-hint");
    await tooltip.waitFor({ state: "visible" });
    const bounds = await tooltip.boundingBox();
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 390);
    if (process.env.SCREENSHOT_DIR) await touchPage.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, "auth-help-mobile.png") });
    await touchPage.touchscreen.tap(8, 8);
    await tooltip.waitFor({ state: "hidden" });
  } finally { await touchContext.close(); }

  // Expired or structurally invalid local sessions cannot render protected content.
  await page.evaluate(() => { sessionStorage.setItem("finez.demo.session.v1", JSON.stringify({ user: { role: "SYSTEM_ADMIN" }, expiresAt: Date.now() + 10000 })); });
  await page.goto(`${baseURL}/admin/negocios`);
  await page.waitForURL("**/login");
  assert.deepEqual(errors, []);
  console.log("OK: raíz a login, validaciones, recuperación honesta, tres roles, límites de navegación, sesiones, logout, registro en dos pasos, solicitud pendiente sin contraseña en texto plano y móvil.");
} finally { await browser.close(); }

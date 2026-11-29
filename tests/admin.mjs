import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const baseURL = process.env.BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || "msedge" });
const context = await browser.newContext({ viewport: { width: 1296, height: 1093 } });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
async function screenshot(name) {
  if (!process.env.SCREENSHOT_DIR) return;
  fs.mkdirSync(process.env.SCREENSHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, name), fullPage: true, animations: "disabled" });
}

try {
  await page.goto(`${baseURL}/login`);
  await page.getByLabel("Correo electrónico o DNI / RUC").fill("admin@finez.demo");
  await page.locator("#login-password").fill("FinEz2026!");
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  await page.waitForURL("**/admin/negocios");
  await page.getByRole("row", { name: "Negocio Bodega Don José" }).waitFor();
  await page.getByRole("button", { name: "Nuevo negocio", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Registrar negocio", exact: true }).click();
  assert.equal(await dialog.locator("#admin-commercialName").getAttribute("aria-invalid"), "true");
  for (const [id, value] of Object.entries({ commercialName: "Ferretería El Progreso", ruc: "20541829632", phone: "987654321", address: "Ate Vitarte, Av. Nicolás Ayllón 1520", firstName: "Rosa Elena", lastName: "Quispe", email: "rosa@example.com", password: "FinEz2026!" })) await dialog.locator(`#admin-${id}`).fill(value);
  await dialog.getByLabel("Giro comercial").selectOption("Ferretería");
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Registrar negocio", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "Negocio registrado y activado" }).waitFor();
  await page.getByRole("row", { name: "Negocio Ferretería El Progreso" }).getByText("Activo", { exact: true }).waitFor();

  const createdRow = page.getByRole("row", { name: "Negocio Ferretería El Progreso", exact: true });
  await createdRow.getByRole("button", { name: "Visualizar resumen de Ferretería El Progreso", exact: true }).click();
  await dialog.getByRole("heading", { name: "Resumen del negocio" }).waitFor();
  await dialog.getByText("rosa@example.com", { exact: true }).waitFor();
  await screenshot("admin-business-summary.png");
  await dialog.getByRole("button", { name: "Cerrar resumen" }).click();
  await createdRow.getByRole("button", { name: "Editar Ferretería El Progreso", exact: true }).click();
  await dialog.locator("#edit-commercialName").fill("");
  await dialog.getByRole("button", { name: "Guardar cambios" }).click();
  assert.equal(await dialog.locator("#edit-commercialName").getAttribute("aria-invalid"), "true");
  await dialog.locator("#edit-commercialName").fill("Ferretería El Progreso Centro");
  await dialog.locator("#edit-ruc").fill("20608945231");
  await dialog.getByRole("button", { name: "Guardar cambios" }).click();
  await dialog.getByRole("alert").filter({ hasText: "Ya existe un negocio con este RUC" }).waitFor();
  await dialog.locator("#edit-ruc").fill("20541829632");
  await dialog.locator("#edit-legalName").fill("Ferretería El Progreso S.A.C.");
  await screenshot("admin-business-edit.png");
  await dialog.getByRole("button", { name: "Guardar cambios" }).click();
  await page.getByRole("status").filter({ hasText: "se actualizaron correctamente" }).waitFor();
  await page.reload();
  const editedRow = page.getByRole("row", { name: "Negocio Ferretería El Progreso Centro", exact: true });
  await editedRow.waitFor();
  await page.locator(".admin-table-scroll").evaluate((node) => { node.scrollLeft = node.scrollWidth; });
  await screenshot("admin-row-actions.png");

  // An open merchant session must also lose access after the global administrator deactivates its store.
  const merchant = await page.context().newPage();
  await merchant.goto(`${baseURL}/login`);
  await merchant.getByLabel("Correo electrónico o DNI / RUC").fill("rosa@example.com");
  await merchant.locator("#login-password").fill("FinEz2026!");
  await merchant.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  await merchant.waitForURL("**/negocio/inicio");
  await editedRow.getByRole("button", { name: "Desactivar", exact: true }).click();
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
  await editedRow.getByText("Activo", { exact: true }).waitFor();
  await editedRow.getByRole("button", { name: "Desactivar", exact: true }).click();
  await screenshot("admin-business-deactivate.png");
  await dialog.getByRole("button", { name: "Confirmar desactivación", exact: true }).click();
  await editedRow.getByText("Inactivo", { exact: true }).waitFor();
  await merchant.waitForURL("**/login");
  await merchant.getByLabel("Correo electrónico o DNI / RUC").fill("rosa@example.com");
  await merchant.locator("#login-password").fill("FinEz2026!");
  await merchant.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  await merchant.getByRole("alert").filter({ hasText: "negocio está inactivo" }).waitFor();
  await editedRow.getByRole("button", { name: "Activar negocio", exact: true }).click();
  await editedRow.getByText("Activo", { exact: true }).waitFor();
  await merchant.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  await merchant.waitForURL("**/negocio/inicio");
  await merchant.getByRole("banner").getByText("Ferretería El Progreso Centro", { exact: true }).waitFor();
  await merchant.close();

  // The seeded demonstration business supports the same actions and survives a reload.
  const seededRow = page.getByRole("row", { name: "Negocio Bodega Don José", exact: true });
  await seededRow.getByRole("button", { name: "Editar Bodega Don José", exact: true }).click();
  await dialog.locator("#edit-phone").fill("912345678");
  await dialog.getByRole("button", { name: "Guardar cambios" }).click();
  await page.getByRole("status").filter({ hasText: "se actualizaron correctamente" }).waitFor();
  await seededRow.getByRole("button", { name: "Desactivar", exact: true }).click();
  await dialog.getByRole("button", { name: "Confirmar desactivación", exact: true }).click();
  await seededRow.getByText("Inactivo", { exact: true }).waitFor();
  await page.reload();
  await seededRow.getByText("Inactivo", { exact: true }).waitFor();
  await seededRow.getByRole("button", { name: "Visualizar resumen de Bodega Don José", exact: true }).click();
  await dialog.getByText("912345678", { exact: true }).waitFor();
  await dialog.getByRole("button", { name: "Cerrar resumen" }).click();
  await seededRow.getByRole("button", { name: "Activar negocio", exact: true }).click();
  await seededRow.getByText("Activo", { exact: true }).waitFor();

  // Fixtures are confined to this isolated test context to exercise pagination and status filters.
  await page.evaluate(() => {
    const key = "finez.demo.registrations.v1";
    const registrations = JSON.parse(localStorage.getItem(key));
    const fixture = registrations[0];
    const samples = [
      ["Botica San Martín", "Farmacia / Botica", "Víctor Hugo", "Huamán", "San Martín de Porres, Av. Perú 2108"],
      ["Minimarket La Esquina", "Bodega / Abarrotes", "Mariana", "Flores Tello", "Surquillo, Calle Dante 380"],
      ["Comercial Los Álamos", "Textil / Ropa", "Jorge Luis", "Paredes", "Gamarra, La Victoria, Galería San Pedro"],
      ["Panadería Central", "Panadería", "Ana", "Torres", "Lima"],
    ];
    for (const [index, [commercialName, businessType, firstName, lastName, address]] of samples.entries()) {
      const storeId = `fixture-${index}`;
      registrations.push({ ...fixture, user: { ...fixture.user, id: `fixture-user-${index}`, storeId, email: `fixture${index}@example.com`, firstName, lastName }, store: { ...fixture.store, id: storeId, commercialName, businessType, address, ruc: `2060000000${index}`, status: index === 3 ? "INACTIVE" : "ACTIVE" } });
    }
    localStorage.setItem(key, JSON.stringify(registrations));
  });
  await page.getByRole("button", { name: "Restablecer filtros y actualizar" }).click();
  await page.getByRole("row", { name: "Negocio Comercial Los Álamos" }).waitFor();
  await page.reload();
  await page.getByRole("row", { name: "Negocio Comercial Los Álamos" }).waitFor();
  await screenshot("admin-figma-desktop.png");
  assert.equal(await page.getByRole("row").count(), 6); // heading + five visible businesses
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await page.getByRole("row", { name: "Negocio Panadería Central" }).waitFor();
  await page.getByLabel("Estado del negocio").selectOption("INACTIVE");
  await page.getByRole("button", { name: "Filtrar", exact: true }).click();
  assert.equal(await page.getByRole("row").count(), 2);
  await page.getByRole("button", { name: "Restablecer filtros y actualizar" }).click();
  await page.getByLabel("Buscar negocio", { exact: true }).fill("Botica");
  await page.getByRole("button", { name: "Filtrar", exact: true }).click();
  await page.getByRole("row", { name: "Negocio Botica San Martín" }).waitFor();
  assert.equal(await page.getByRole("row").count(), 2);
  await page.getByRole("button", { name: "Restablecer filtros y actualizar" }).click();
  await page.getByLabel("Búsqueda global de negocios").fill("Los Álamos");
  await page.getByRole("row", { name: "Negocio Comercial Los Álamos" }).waitFor();
  assert.equal(await page.getByRole("row").count(), 2);
  await page.getByLabel("Búsqueda global de negocios").fill("");
  await page.setViewportSize({ width: 390, height: 844 });
  await screenshot("admin-figma-mobile.png");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.getByRole("button", { name: "Abrir menú de administración" }).click();
  await page.getByRole("navigation", { name: "Navegación de administración" }).getByRole("link", { name: "Mi cuenta" }).click();
  await page.waitForURL("**/admin/cuenta");
  await page.getByRole("heading", { name: "Mi cuenta", exact: true }).waitFor();
  await page.setViewportSize({ width: 1296, height: 1093 });
  await page.getByRole("button", { name: "Cerrar sesión", exact: true }).click();
  await page.waitForURL("**/login");
  await page.getByLabel("Correo electrónico o DNI / RUC").fill("rosa@example.com");
  await page.locator("#login-password").fill("FinEz2026!");
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  await page.waitForURL("**/negocio/inicio");
  await page.getByRole("banner").getByText("Ferretería El Progreso Centro", { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log("OK: resumen, edición validada, desactivación con confirmación, revocación de sesión abierta, reactivación, persistencia, filtros, paginación y móvil.");
} finally { await browser.close(); }

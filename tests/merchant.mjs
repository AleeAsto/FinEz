import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const baseURL = process.env.BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || "msedge" });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const field = (id) => page.locator(`#${id}:visible`);
async function screenshot(name) {
  if (!process.env.SCREENSHOT_DIR) return;
  fs.mkdirSync(process.env.SCREENSHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, name), fullPage: true, animations: "disabled" });
}
async function go(route, title) { await page.goto(`${baseURL}${route}`); await page.getByRole("heading", { name: title, exact: true }).waitFor(); }
async function login(email) {
  await page.goto(`${baseURL}/login`);
  await field("login-identifier").fill(email); await field("login-password").fill("FinEz2026!");
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
}
async function logout() { await page.getByRole("button", { name: "Cerrar sesión", exact: true }).first().click(); await page.waitForURL("**/login"); }
async function workspace() { return page.evaluate(() => JSON.parse(localStorage.getItem("finez.demo.merchant.v1.store-demo"))); }
async function addProduct(name) {
  await page.getByRole("button", { name: "Agregar producto o servicio", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Agregar producto o servicio", exact: true });
  await dialog.getByRole("searchbox").fill(name);
  await dialog.getByRole("button", { name: "Agregar", exact: true }).first().click();
}

try {
  await login("comercio@finez.demo");
  await page.waitForURL("**/negocio/inicio");
  await page.getByRole("heading", { name: "Dashboard General" }).waitFor();
  await screenshot("merchant-dashboard.png");
  assert.equal(await page.locator("header input").count(), 0);
  for (const [route, title, image] of [["/negocio/clientes", "Clientes", "merchant-customers.png"], ["/negocio/productos", "Productos y servicios", "merchant-products.png"], ["/negocio/ventas", "Ventas a crédito", "merchant-sales.png"], ["/negocio/cobros", "Cobros", "merchant-collections.png"]]) { await go(route, title); await screenshot(image); }
  await page.getByRole("link", { name: "Cobrar", exact: true }).first().click();
  await page.getByRole("heading", { name: "Registro de cobro", exact: true }).waitFor();
  await screenshot("merchant-payment.png");
  await go("/negocio/ventas/nueva", "Nueva Venta a Crédito");
  await addProduct("Arroz Costeño");
  await page.getByLabel("Cantidad de Arroz Costeño Extra 5kg").fill("4");
  await addProduct("Licuadora Oster");
  await addProduct("Balón de Gas");
  await field("sale-initial").fill("53");
  await screenshot("merchant-new-installment-sale.png");
  await page.getByLabel("Pago único al corte", { exact: false }).check();
  await page.getByRole("heading", { name: "Nueva Venta a Crédito — Pago Único", exact: true }).waitFor();
  await screenshot("merchant-new-single-sale.png");

  await go("/negocio/clientes", "Clientes");
  await page.getByRole("button", { name: /Nuevo cliente/i }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Guardar cliente" }).click();
  await page.getByRole("dialog").getByRole("alert").waitFor();
  for (const [id, value] of Object.entries({ "customer-name": "Cliente de prueba", "customer-document": "77889900", "customer-phone": "987654321", "customer-limit": "500.00", "customer-rate": "0", "customer-late-rate": "0" })) await field(id).fill(value);
  await page.getByRole("dialog").getByRole("button", { name: "Guardar cliente" }).click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.getByRole("searchbox", { name: "Buscar cliente" }).fill("77889900");
  const customerRow = page.getByRole("row", { name: "Cliente Cliente de prueba", exact: true });
  await customerRow.getByRole("button", { name: "Detalle", exact: true }).click();
  await page.getByRole("dialog").getByText("S/ 500.00", { exact: true }).first().waitFor();
  await page.getByRole("button", { name: "Cerrar detalle" }).click();
  await customerRow.getByRole("button", { name: "Editar", exact: true }).click();
  await field("customer-phone").fill("912345678");
  await page.getByRole("button", { name: "Guardar cliente" }).click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await customerRow.getByText("Cel. 912345678").waitFor();

  await go("/negocio/productos", "Productos y servicios");
  await page.getByRole("button", { name: "Nuevo producto o servicio", exact: true }).click();
  await field("product-type").selectOption("SERVICE");
  for (const [id, value] of Object.entries({ "product-name": "Servicio de prueba", "product-category": "Servicios técnicos", "product-unit": "Servicio", "product-cash": "50.00", "product-credit": "60.00" })) await field(id).fill(value);
  await page.getByRole("button", { name: "Guardar artículo", exact: true }).click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.getByRole("searchbox", { name: "Buscar artículo" }).fill("Servicio de prueba");
  await page.getByRole("row", { name: "Artículo Servicio de prueba", exact: true }).waitFor();
  let state = await workspace();
  const customer = state.customers.find((item) => item.document === "77889900");
  const initialSales = state.sales.length;
  await go("/negocio/ventas/nueva", "Nueva Venta a Crédito");
  await field("sale-customer").selectOption(customer.id);
  await addProduct("Servicio de prueba");
  await page.getByLabel("Cantidad de Servicio de prueba").fill("20");
  await page.getByRole("alert").filter({ hasText: "supera la línea" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Registrar y emitir venta a crédito", exact: true }).isDisabled(), true);
  await page.getByLabel("Cantidad de Servicio de prueba").fill("2");
  await field("sale-installments").selectOption("3");
  await page.getByRole("button", { name: "Registrar y emitir venta a crédito", exact: true }).click();
  await page.waitForURL("**/negocio/ventas");
  state = await workspace();
  assert.equal(state.sales.length, initialSales + 1);
  const installmentSale = state.sales.at(-1);
  assert.equal(installmentSale.principal, "120.00");
  assert.deepEqual(installmentSale.schedule.map((item) => item.amount), ["40.00", "40.00", "40.00"]);
  const installmentCapital = state.obligations.filter((item) => item.saleId === installmentSale.id).reduce((total, item) => total + Number(item.capital), 0);
  assert.equal(installmentCapital, 120);

  await go("/negocio/ventas/pago-unico", "Nueva Venta a Crédito — Pago Único");
  await field("sale-customer").selectOption(customer.id);
  await addProduct("Servicio de prueba");
  const historicDate = new Date(); historicDate.setUTCDate(historicDate.getUTCDate() - 75);
  await field("sale-date").fill(historicDate.toISOString().slice(0, 10));
  await page.getByRole("button", { name: "Registrar y emitir venta a crédito", exact: true }).click();
  await page.waitForURL("**/negocio/ventas");
  state = await workspace();
  const singleSale = state.sales.at(-1);
  assert.equal(singleSale.mode, "SINGLE"); assert.equal(singleSale.principal, "60.00");
  const obligation = state.obligations.find((item) => item.saleId === singleSale.id);
  await go(`/negocio/cobros/registro?obligacion=${obligation.id}`, "Registro de cobro");
  const exactAmount = await field("payment-amount").inputValue();
  await field("payment-amount").fill("1"); await field("payment-receipt").fill("REC-TEST-MERCHANT");
  await page.getByRole("button", { name: "Confirmar cobro", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "No se permiten pagos parciales" }).waitFor();
  await field("payment-amount").fill(exactAmount);
  await page.getByRole("button", { name: "Confirmar cobro", exact: true }).click();
  await page.waitForURL("**/negocio/cobros");
  state = await workspace();
  assert.equal(state.obligations.find((item) => item.id === obligation.id).paid, true);
  assert.equal(state.payments.at(-1).capital, "60.00");
  assert.equal(state.obligations.filter((item) => item.customerId === customer.id && !item.paid).reduce((total, item) => total + Number(item.capital), 0), 120);
  await page.reload();
  await page.getByRole("button", { name: /Historial de pagos/ }).click();
  await page.getByText("REC-TEST-MERCHANT", { exact: true }).waitFor();

  for (const [route, title] of [["/negocio/inicio", "Dashboard General"], ["/negocio/clientes", "Clientes"], ["/negocio/ventas/nueva", "Nueva Venta a Crédito"], ["/negocio/productos", "Productos y servicios"]]) {
    await page.setViewportSize({ width: 390, height: 844 }); await go(route, title);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route);
  }
  await screenshot("merchant-mobile.png");
  await page.getByRole("button", { name: "Abrir menú", exact: true }).click();
  await page.getByRole("dialog", { name: "Menú del negocio" }).getByRole("link", { name: "Clientes", exact: true }).click();
  await page.waitForURL("**/negocio/clientes");
  await page.setViewportSize({ width: 1440, height: 1000 });

  // A newly created business must not inherit the demonstration business's customers or products.
  await logout(); await login("admin@finez.demo"); await page.waitForURL("**/admin/negocios");
  await page.getByRole("button", { name: "Nuevo negocio", exact: true }).click();
  for (const [id, value] of Object.entries({ "admin-commercialName": "Negocio aislado", "admin-ruc": "20999888777", "admin-phone": "987654321", "admin-firstName": "José", "admin-lastName": "Prueba", "admin-email": "aislado@example.com", "admin-password": "FinEz2026!" })) await field(id).fill(value);
  await field("admin-businessType").selectOption("Bazar"); await field("admin-acceptedTerms").check();
  await page.getByRole("button", { name: "Registrar negocio", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "Negocio registrado y activado" }).waitFor();
  await logout(); await login("aislado@example.com"); await page.waitForURL("**/negocio/inicio");
  await go("/negocio/clientes", "Clientes");
  assert.equal(await page.getByRole("row").count(), 2); // header + empty message
  assert.equal(await page.getByText("Cliente de prueba", { exact: true }).count(), 0);
  await go("/negocio/productos", "Productos y servicios");
  assert.equal(await page.getByRole("row").count(), 2);
  assert.deepEqual(errors, []);
  console.log("OK: ocho vistas, clientes y catálogo, cuotas y pago único, límite, cobro íntegro, capital liberado, persistencia, móvil y aislamiento por negocio.");
} finally { await browser.close(); }

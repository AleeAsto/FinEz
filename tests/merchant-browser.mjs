import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import net from "node:net";

const email = process.env.FINEZ_TEST_EMAIL;
const password = process.env.FINEZ_TEST_PASSWORD;
if (!email || !password) throw new Error("Proporciona por entorno FINEZ_TEST_EMAIL y FINEZ_TEST_PASSWORD de un administrador de negocio existente.");
const { chromium } = createRequire(import.meta.url)("playwright");
const port = await new Promise((resolve) => {
  const socket = net.createServer(); socket.listen(0, "127.0.0.1", () => { const selected = socket.address().port; socket.close(() => resolve(selected)); });
});
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
  windowsHide: true, stdio: "ignore", env: { ...process.env, APP_URL: base },
});
let browser;
try {
  for (let attempt = 0; attempt < 80; attempt++) {
    try { if ((await fetch(`${base}/login`)).ok) break; } catch { /* Wait for the production server. */ }
    if (attempt === 79) throw new Error("El servidor no inició.");
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || "msedge" });
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    const errors = []; page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`${base}/login`);
    await page.locator("#login-identifier").fill(email);
    await page.locator('input[name="password"]').fill(password);
    await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
    await page.waitForURL("**/negocio/inicio");
    const routes = [
      ["inicio", "Dashboard General"], ["clientes", "Clientes"], ["productos", "Productos y servicios"],
      ["ventas", "Ventas a crédito"], ["ventas/nueva", "Nueva Venta a Crédito"],
      ["ventas/pago-unico", "Nueva Venta a Crédito — Pago Único"], ["cobros", "Cobros"], ["cobros/registro", "Obligación no disponible"],
    ];
    for (const [route, title] of routes) {
      await page.goto(`${base}/negocio/${route}`);
      await page.getByRole("heading", { name: title, exact: true }).waitFor();
      await page.getByText("Vista previa con listas vacías.", { exact: false }).waitFor();
      assert.equal(await page.getByRole("heading", { name: "Módulo no disponible", exact: true }).count(), 0);
      assert.deepEqual(await page.locator(".m-error[role=alert], .auth-error[role=alert]").allTextContents(), []);
      if (route === "inicio") await page.getByText("SIN DATOS", { exact: true }).waitFor();
      if (route === "clientes") {
        assert.equal(await page.locator('tr[aria-label^="Cliente "]').count(), 0);
        await page.getByRole("button", { name: /Nuevo cliente/ }).click();
        const dialog = page.getByRole("dialog", { name: "Nuevo cliente", exact: true });
        await dialog.locator("#customer-name").fill("Borrador sin guardar");
        assert.ok(await dialog.getByRole("button", { name: "Guardar cliente", exact: true }).isDisabled());
        await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
      }
      if (route === "productos") {
        assert.equal(await page.locator('tr[aria-label^="Artículo "]').count(), 0);
        await page.getByRole("button", { name: "Nuevo producto o servicio", exact: true }).click();
        const dialog = page.getByRole("dialog", { name: "Nuevo producto o servicio", exact: true });
        await dialog.locator("#product-name").fill("Borrador sin guardar");
        assert.ok(await dialog.getByRole("button", { name: "Guardar artículo", exact: true }).isDisabled());
        await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
      }
    }
    await page.goto(`${base}/negocio/configuracion`);
    await page.getByRole("heading", { name: "Mis negocios y accesos", exact: true }).waitFor();
    assert.ok(await page.getByRole("button", { name: "Registrar otro negocio", exact: true }).isEnabled());
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    assert.equal(await page.evaluate(async () => (await fetch("/api/businesses")).status), 403);
    if (viewport.width < 600) await page.getByRole("button", { name: "Abrir menú", exact: true }).click();
    await page.getByRole("button", { name: "Cerrar sesión", exact: true }).click();
    await page.waitForURL("**/login");
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log("PASS Supabase real: ocho vistas del comerciante con listas vacías, formularios accesibles sin guardados ficticios, Configuración, rechazo de acceso global y logout; escritorio/móvil. Sin escribir datos de negocio ni almacenamiento local.");
} finally {
  if (browser) await browser.close();
  server.kill();
}

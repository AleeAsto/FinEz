import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import net from "node:net";

const email = process.env.FINEZ_TEST_EMAIL;
const password = process.env.FINEZ_TEST_PASSWORD;
if (!email || !password) throw new Error("Proporciona FINEZ_TEST_EMAIL y FINEZ_TEST_PASSWORD por entorno para una cuenta global de prueba existente. No se crean cuentas ni se usa una contraseña predeterminada.");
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
    await page.goto(`${base}/admin/negocios`);
    await page.waitForURL("**/login");
    assert.equal(await page.getByText("Probar con una cuenta de demostración").count(), 0);
    await page.locator("#login-identifier").fill(email);
    await page.locator('input[name="password"]').fill(password);
    await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
    await page.waitForURL("**/admin/negocios");
    await page.getByRole("heading", { name: "Negocios registrados", exact: true }).waitFor();
    await page.waitForFunction(() => document.querySelector('.admin-businesses')?.getAttribute('aria-busy') === 'false');
    assert.deepEqual(await page.locator(".auth-error[role=alert], .m-error[role=alert]").allTextContents(), []);
    const sessionResponse = await page.evaluate(async () => {
      const response = await fetch("/api/auth/session");
      return { status: response.status, cacheControl: response.headers.get("cache-control"), data: await response.json() };
    });
    assert.equal(sessionResponse.status, 200);
    assert.match(sessionResponse.cacheControl, /no-store/);
    const session = sessionResponse.data;
    assert.equal(session.user.role, "SYSTEM_ADMIN");
    assert.ok(session.contexts.some((item) => item.role === "SYSTEM_ADMIN"));
    assert.equal(await page.evaluate(async () => (await fetch("/api/businesses")).status), 200);
    await page.reload();
    await page.getByRole("heading", { name: "Negocios registrados", exact: true }).waitFor();
    const separate = await browser.newContext();
    assert.equal(await (await separate.request.get(`${base}/api/auth/session`)).json(), null);
    assert.equal((await separate.request.get(`${base}/api/businesses`)).status(), 401);
    await separate.close();
    if (viewport.width < 600) await page.getByRole("button", { name: "Abrir menú de administración", exact: true }).click();
    await page.getByRole("button", { name: "Cerrar sesión", exact: true }).click();
    await page.waitForURL("**/login");
    assert.equal(await page.evaluate(async () => (await fetch("/api/auth/session")).json()), null);
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log("PASS Supabase real: login global, listado autorizado, persistencia de sesión al recargar, navegador independiente y logout; escritorio y móvil. No se crearon ni modificaron negocios o identidades.");
} finally {
  if (browser) await browser.close();
  server.kill();
}

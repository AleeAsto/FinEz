import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import net from "node:net";

const { chromium } = createRequire(import.meta.url)("playwright");
const port = await new Promise((resolve) => {
  const socket = net.createServer(); socket.listen(0, "127.0.0.1", () => { const selected = socket.address().port; socket.close(() => resolve(selected)); });
});
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
  windowsHide: true, stdio: "ignore", env: { ...process.env, APP_URL: base, NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "", SUPABASE_SECRET_KEY: "" },
});
let browser;
try {
  for (let attempt = 0; attempt < 80; attempt++) {
    try { if ((await fetch(`${base}/login`)).ok) break; } catch { /* Wait for the production server. */ }
    if (attempt === 79) throw new Error("El servidor no inició.");
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  const denied = await fetch(`${base}/api/businesses`, { method: "PATCH", headers: { Origin: "https://attacker.example", "Content-Type": "application/json" }, body: "{}" });
  assert.equal(denied.status, 403);
  for (const [route, method] of [["/api/finance/sale", "POST"], ["/api/finance/payment", "POST"], ["/api/customer-access", "POST"], ["/api/account", "PATCH"], ["/api/account", "POST"], ["/api/businesses/mine", "PATCH"]]) {
    const blocked = await fetch(base + route, { method, headers: { Origin: "https://attacker.example", "Content-Type": "application/json" }, body: "{}" });
    assert.equal(blocked.status, 403, `${route}: rechaza origen ajeno antes de procesar datos`);
    const anonymous = await fetch(base + route, { method, headers: { Origin: base, "Content-Type": "application/json" }, body: "{}" });
    assert.ok([401, 503].includes(anonymous.status), `${route}: no permite escrituras sin sesión`);
  }
  for (const action of ["reset", "password"]) {
    const response = await fetch(`${base}/api/auth/${action}`, { method: "POST", headers: { Origin: base, "Content-Type": "application/json" }, body: "{}" });
    assert.equal(response.status, 404);
  }
  const noBackend = await fetch(`${base}/api/auth/session`);
  const configured = noBackend.status === 200;
  if (configured) assert.equal(await noBackend.json(), null);
  else {
    assert.equal(noBackend.status, 503);
    assert.match((await noBackend.json()).error, /backend|Supabase/);
  }
  browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || "msedge" });
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    const errors = []; page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`${base}/login`);
    await page.getByRole("heading", { name: "Inicia sesión en FinEz" }).waitFor();
    assert.equal(await page.getByRole("button", { name: "¿Olvidaste tu contraseña?", exact: true }).count(), 0);
    if (!configured) await page.getByRole("alert").filter({ hasText: "backend" }).waitFor();
    await page.evaluate(() => localStorage.setItem("finez.demo.session.v1", JSON.stringify({ user: { role: "SYSTEM_ADMIN" }, expiresAt: Date.now() + 999999 })));
    await page.reload();
    assert.ok(page.url().endsWith("/login"));
    assert.equal(await page.getByText("Probar con una cuenta de demostración").count(), 0);
    await page.getByRole("button", { name: "Ayuda sobre correo electrónico", exact: true }).focus();
    await page.locator("#login-identifier-hint").waitFor({ state: "visible" });
    await page.keyboard.press("Escape");
    await page.locator("#login-identifier-hint").waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
    assert.equal(await page.locator("#login-identifier").getAttribute("aria-invalid"), "true");
    assert.equal(await page.locator("#login-password").getAttribute("aria-invalid"), "true");
    assert.ok(page.url().endsWith("/login"));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log(`PASS navegador escritorio/móvil: tooltips, validación, ausencia de fallback demo y rechazo CSRF. Build ${configured ? "configurado: sesión anónima nula" : "sin configuración: error explícito"}. Sin crear cuentas.`);
} finally {
  if (browser) await browser.close();
  server.kill();
}

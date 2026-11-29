import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const loadPackage = createRequire(import.meta.url);
const { chromium } = loadPackage("playwright");
const directory = path.dirname(fileURLToPath(import.meta.url));

const baseURL = process.env.BASE_URL || "http://localhost:3000";
const routes = [
  ["/negocio/inicio", "Dashboard General"],
  ["/negocio/clientes", "Clientes"],
  ["/negocio/ventas", "Ventas a crédito"],
  ["/negocio/cobros", "Cobros"],
  ["/negocio/productos", "Productos y servicios"],
  ["/negocio/configuracion", "Configuración"],
];

async function main() {
  const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || "msedge" });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const response = await page.goto(baseURL);
    assert.equal(response.status(), 200);
    await page.waitForURL("**/login");
    await page.getByLabel("Correo electrónico o DNI / RUC").and(page.locator("input")).fill("comercio@finez.demo");
    await page.locator("#login-password").fill("FinEz2026!");
    await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
    await page.waitForURL(`**${routes[0][0]}`);
    await page.getByRole("heading", { level: 1, name: "Dashboard General", exact: true }).waitFor();
    const sidebar = await page.getByRole("complementary", { name: "Menú del negocio", exact: true }).elementHandle();
    const header = await page.getByRole("banner").elementHandle();
    for (const [href, title] of routes) {
      await page.locator(`aside nav a[href="${href}"]`).click();
      await page.waitForURL(`**${href}`);
      await page.getByRole("heading", { level: 1, name: title, exact: true }).waitFor();
      assert.equal(await sidebar.evaluate((node) => node === document.querySelector("aside")), true);
      assert.equal(await header.evaluate((node) => node === document.querySelector("header")), true);
      assert.equal(await page.locator("aside nav a[aria-current='page']").getAttribute("href"), href);
    }
    assert.equal(await page.getByRole("searchbox").count(), 0);
    assert.equal(await page.locator("header input").count(), 0);
    assert.equal(await page.getByText("Reportes", { exact: true }).count(), 0);
    assert.equal(await page.getByRole("button", { name: "Cerrar sesión" }).first().isEnabled(), true);
    for (const [href, title] of routes) {
      assert.equal((await page.goto(`${baseURL}${href}`)).status(), 200);
      await page.getByRole("heading", { level: 1, name: title, exact: true }).waitFor();
      assert.equal(await page.locator("aside nav a[aria-current='page']").getAttribute("href"), href);
    }
    for (const href of ["/admin/negocios", "/portal"]) {
      await page.goto(`${baseURL}${href}`);
      await page.waitForURL("**/negocio/inicio");
    }
    await page.goto(`${baseURL}/negocio/inicio`);
    await page.getByRole("heading", { level: 1, name: "Dashboard General", exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.locator("aside img, header img").evaluateAll((nodes) => Promise.all(nodes.map((node) => node.decode())));
    const images = await page.locator("aside img, header img").evaluateAll((nodes) => nodes.map((node) => ({ src: node.getAttribute("src"), loaded: node.complete && node.naturalWidth > 0, width: node.getBoundingClientRect().width, height: node.getBoundingClientRect().height, expectedWidth: Number(node.getAttribute("width")), expectedHeight: Number(node.getAttribute("height")) })));
    for (const img of images) {
      assert.equal(img.loaded, true, img.src);
      assert.ok(Math.abs(img.width - img.expectedWidth) < 0.1, img.src);
      assert.ok(Math.abs(img.height - img.expectedHeight) < 0.1, img.src);
      assert.ok(fs.statSync(path.join(directory, "..", "public", img.src)).size > 0);
    }
    const outputDir = process.env.SCREENSHOT_DIR;
    if (outputDir) {
      fs.mkdirSync(outputDir, { recursive: true });
      await page.screenshot({ path: path.join(outputDir, "finez-desktop.png"), fullPage: true });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Abrir menú" }).click();
    const dialog = page.getByRole("dialog", { name: "Menú del negocio" });
    await dialog.waitFor();
    await dialog.getByRole("link", { name: "Clientes", exact: true }).click();
    await page.waitForURL("**/negocio/clientes");
    await dialog.waitFor({ state: "hidden" });
    await page.getByRole("heading", { level: 1, name: "Clientes", exact: true }).waitFor();
    await page.getByRole("button", { name: "Abrir menú" }).click();
    await dialog.waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    if (outputDir) await page.screenshot({ path: path.join(outputDir, "finez-mobile.png"), fullPage: true });
    assert.deepEqual(errors, []);
    console.log("OK: seis rutas, acceso directo, menú activo, layouts persistentes, roles separados, assets originales, menú móvil y consola sin errores.");
  } finally {
    await browser.close();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });

import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { createServer } from "vite";

const require = createRequire(process.env.PLAYWRIGHT_PACKAGE_DIR ? path.join(process.env.PLAYWRIGHT_PACKAGE_DIR, "package.json") : import.meta.url);
const { chromium } = require("playwright");
const customer = { id: "customer", name: "Cliente de prueba", document: "12345678", phone: "", active: true, limit: "1500", maxInstallments: 6, cutDay: 10, payDay: 20, annualRate: "18", annualLateRate: "12", currency: "PEN" };
const product = { id: "product", code: "P1", name: "Artículo de prueba", type: "PRODUCT", category: "Prueba", unit: "Unidad", cashPrice: "100", creditPrice: "110", installments: true, single: true, active: true };
const workspace = { version: 1, storeId: "store", customers: [customer], products: [product], sales: [], obligations: [], payments: [] };
const entry = `import React, { Activity, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { NewSalePage } from '@/modules/merchant/presentation/new-sale-page';
function App() {
  const [visible, setVisible] = useState(true);
  return <><button onClick={() => setVisible(false)}>Otra sección</button><button onClick={() => setVisible(true)}>Crear nueva venta</button>
    <Activity mode={visible ? 'visible' : 'hidden'}><NewSalePage initialMode={new URLSearchParams(location.search).get('mode') || 'INSTALLMENTS'} /></Activity></>;
}
createRoot(document.getElementById('root')).render(<App />);`;
const server = await createServer({
  configFile: false,
  resolve: { alias: { "@": process.cwd() } },
  optimizeDeps: { include: ["react", "react-dom/client", "react/jsx-dev-runtime", "lucide-react", "decimal.js"] },
  oxc: { jsx: { runtime: "automatic" } },
  server: { host: "127.0.0.1", port: 0 },
  plugins: [{
    name: "sale-activity-regression", enforce: "pre",
    resolveId(id) {
      if (id === "next/link") return "\0link";
      if (id.endsWith("/merchant-provider")) return "\0provider";
      if (id.endsWith("/merchant-service")) return "\0service";
      if (id === "/__sale.jsx") return id;
    },
    load(id) {
      if (id === "\0link") return `import React from 'react'; export default function Link(props) { return React.createElement('a', props); }`;
      if (id === "\0provider") return `const data = ${JSON.stringify(workspace)}; export function useMerchant() { return { data, reload: async () => {}, canPersist: true }; }`;
      if (id === "\0service") return `export const merchantBackendMessage = ''; export const merchantService = { async registerSale(storeId, input) {
        window.saleCount = (window.saleCount || 0) + 1;
        return { id: 'sale-' + window.saleCount, code: 'V-' + window.saleCount, principal: '100', currency: 'PEN', schedule: [], items: [] };
      } };`;
      if (id === "/__sale.jsx") return entry;
    },
    configureServer(vite) {
      vite.middlewares.use((req, res, next) => {
        if (!req.url.startsWith("/test")) return next();
        void vite.transformIndexHtml(req.url, '<!doctype html><html lang="es"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="/__sale.jsx"></script></body></html>').then((html) => {
          res.setHeader("Content-Type", "text/html"); res.end(html);
        });
      });
    },
  }],
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || "msedge" });
  const base = `http://127.0.0.1:${server.httpServer.address().port}`;
  for (const width of [1280, 390]) {
    for (const mode of ["INSTALLMENTS", "SINGLE"]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(`${base}/test?mode=${mode}`);
      const heading = page.getByRole("heading", { name: /^Nueva Venta a Crédito/ });
      await heading.waitFor();
      await page.getByRole("button", { name: "Agregar producto o servicio", exact: true }).click();
      await page.getByRole("button", { name: "Agregar", exact: true }).click();
      await page.locator("#sale-initial").fill("5");
      await page.getByRole("button", { name: "Otra sección", exact: true }).click();
      await heading.waitFor({ state: "hidden" });
      await page.getByRole("button", { name: "Crear nueva venta", exact: true }).click();
      await heading.waitFor();
      assert.equal(await page.locator("#sale-initial").inputValue(), "5", "El borrador debe conservarse");
      assert.equal(await page.getByRole("spinbutton", { name: "Cantidad de Artículo de prueba", exact: true }).count(), 1);
      for (let iteration = 1; iteration <= 2; iteration++) {
        if (iteration === 2) {
          assert.equal(await page.locator("#sale-customer").inputValue(), "");
          assert.equal(await page.locator("#sale-initial").inputValue(), "0");
          assert.equal(await page.getByRole("spinbutton", { name: "Cantidad de Artículo de prueba", exact: true }).count(), 0);
          assert.equal(await page.getByRole("radio", { name: mode === "SINGLE" ? /Pago único al corte/ : /Pago en cuotas programadas/ }).isChecked(), true);
          await page.locator("#sale-customer").selectOption("customer");
          await page.getByRole("button", { name: "Agregar producto o servicio", exact: true }).click();
          await page.getByRole("button", { name: "Agregar", exact: true }).click();
        }
        await page.getByRole("button", { name: "Registrar y emitir venta a crédito", exact: true }).click();
        await page.getByRole("heading", { name: "Venta registrada", exact: true }).waitFor();
        assert.equal(await page.evaluate(() => window.saleCount), iteration);
        await page.getByRole("button", { name: "Otra sección", exact: true }).click();
        await page.getByRole("heading", { name: "Venta registrada", exact: true }).waitFor({ state: "hidden" });
        await page.getByRole("button", { name: "Crear nueva venta", exact: true }).click();
        await heading.waitFor();
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
  console.log("PASS: React Activity conserva borradores y reinicia ventas completadas; dos ventas consecutivas, ambas modalidades, escritorio y móvil. Servicios aislados, sin escrituras remotas.");
} finally {
  await browser?.close();
  await server.close();
}

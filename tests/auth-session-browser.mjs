import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { createServer } from "vite";

// Isolated regression: no requests reach Supabase. The bundled Playwright path is optional.
const require = createRequire(process.env.PLAYWRIGHT_PACKAGE_DIR ? path.join(process.env.PLAYWRIGHT_PACKAGE_DIR, "package.json") : import.meta.url);
const { chromium } = require("playwright");
const admin = { user: { firstName: "Superadmin", role: "SYSTEM_ADMIN" }, contexts: [{ id: "global", role: "SYSTEM_ADMIN" }], activeContextId: "global" };
const entry = `
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider, AuthGuard, useAuth } from '@/modules/auth/presentation/auth-provider';
import { LoginForm } from '@/modules/auth/presentation/login-form';
function App() {
 const { session, ready, logout, setSession } = useAuth();
 const [route, setRoute] = useState(location.pathname);
 useEffect(() => { const update = () => setRoute(location.pathname); window.addEventListener('test-navigation', update); return () => window.removeEventListener('test-navigation', update); }, []);
 return <><output id="session">{ready ? session?.user.firstName ?? 'anonymous' : 'loading'}</output>
 <button id="explicit-session" onClick={() => setSession({user:{firstName:'Nueva sesión',role:'SYSTEM_ADMIN'},contexts:[{id:'global',role:'SYSTEM_ADMIN'}],activeContextId:'global'})}>Establecer sesión nueva</button>
 {route === '/login' ? <LoginForm /> : <AuthGuard role="SYSTEM_ADMIN"><button onClick={() => void logout()}>Cerrar sesión</button></AuthGuard>}</>;
}
createRoot(document.getElementById('root')).render(<AuthProvider><App /></AuthProvider>);`;
const navigation = `
const router = { replace(url) { history.replaceState(null, '', url); window.dispatchEvent(new Event('test-navigation')); }, refresh() {} };
export const useRouter = () => router;
export const useSearchParams = () => new URLSearchParams(location.search);`;
const server = await createServer({
  configFile: false, resolve: { alias: { "@": process.cwd() } },
  optimizeDeps: { exclude: ["next/navigation", "next/link"], include: ["react", "react-dom/client", "react/jsx-dev-runtime", "lucide-react", "zod"] },
  define: { "process.env": "{}" }, oxc: { jsx: { runtime: "automatic" } },
  server: { host: "127.0.0.1", port: 0 },
  plugins: [{
    name: "isolated-auth-test",
    enforce: "pre",
    resolveId(id) { if (id === "next/navigation") return "\0test-navigation"; if (id === "next/link") return "\0test-link"; if (id === "/__auth_test.jsx") return id; },
    load(id) {
      if (id === "\0test-navigation") return navigation;
      if (id === "\0test-link") return "import React from 'react'; export default function Link(props) { return React.createElement('a', props); }";
      if (id === "/__auth_test.jsx") return entry;
    },
    configureServer(vite) {
      vite.middlewares.use((request, response, next) => {
        if (!["/login", "/admin/negocios"].includes(request.url)) return next();
        void vite.transformIndexHtml(request.url, '<!doctype html><html><body><div id="root"></div><script type="module" src="/__auth_test.jsx"></script></body></html>').then((html) => { response.setHeader("Content-Type", "text/html"); response.end(html); });
      });
    },
  }],
});
await server.listen();
const base = `http://127.0.0.1:${server.httpServer.address().port}`;
let browser;
function deferred() { let resolve; const promise = new Promise((done) => { resolve = done; }); return { promise, resolve }; }
try {
  browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || "msedge" });
  const context = await browser.newContext();
  let signedOut = false;
  let failLogout = false;
  let delayNext = false;
  let heldRoute;
  let heldStarted = deferred();
  await context.route("**/api/auth/session", async (route) => {
    if (delayNext) { delayNext = false; heldRoute = route; heldStarted.resolve(); return; }
    await route.fulfill({ json: signedOut ? null : admin });
  });
  await context.route("**/api/auth/logout", async (route) => {
    if (failLogout) { failLogout = false; await route.fulfill({ status: 503, json: { error: "No se pudo cerrar la sesión. Reintenta." } }); return; }
    signedOut = true; await route.fulfill({ json: { ok: true } });
  });
  const page = await context.newPage();
  await page.goto(`${base}/admin/negocios`);
  await page.getByRole("button", { name: "Cerrar sesión", exact: true }).waitFor();

  // An older restore must not erase a newer explicit session.
  delayNext = true;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await heldStarted.promise;
  await page.locator("#explicit-session").click();
  await heldRoute.fulfill({ json: null });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.waitForFunction(() => document.querySelector("#session").textContent === "Nueva sesión");
  assert.equal(new URL(page.url()).pathname, "/admin/negocios");

  // A failed server logout keeps the user signed in and allows another attempt.
  failLogout = true;
  await page.getByRole("button", { name: "Cerrar sesión", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "Reintenta" }).waitFor();
  assert.equal(new URL(page.url()).pathname, "/admin/negocios");
  assert.equal(await page.locator("#session").textContent(), "Nueva sesión");

  // A pre-logout response must not bounce the superadmin back from login.
  heldStarted = deferred(); delayNext = true;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await heldStarted.promise;
  await page.getByRole("button", { name: "Cerrar sesión", exact: true }).click();
  await page.waitForURL(`${base}/login`);
  try { await heldRoute.fulfill({ json: admin }); } catch { /* A document navigation aborts the old restore. */ }
  await page.getByRole("heading", { name: "Inicia sesión en FinEz", exact: true }).waitFor();
  await page.waitForFunction(() => document.querySelector("#session").textContent === "anonymous");
  assert.equal(new URL(page.url()).pathname, "/login");
  await page.reload();
  await page.waitForFunction(() => document.querySelector("#session").textContent === "anonymous");

  // The other tab must discard its own cached admin session too.
  signedOut = false;
  const other = await context.newPage();
  await other.goto(`${base}/admin/negocios`);
  await other.getByRole("button", { name: "Cerrar sesión", exact: true }).waitFor();
  signedOut = true;
  await page.evaluate(() => { const channel = new BroadcastChannel("finez-auth"); channel.postMessage("logout"); channel.close(); });
  await other.waitForURL(`${base}/login`);
  await other.waitForFunction(() => document.querySelector("#session").textContent === "anonymous");
  await context.close();
  console.log("PASS isolated auth: pending restore after explicit session, superadmin logout, reload and cross-tab logout. No Supabase writes.");
} finally { if (browser) await browser.close(); await server.close(); }

import { mkdtempSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile, execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import net from "node:net";

const root = fileURLToPath(new URL("../", import.meta.url));
const pgBin = process.env.TEST_PG_BIN || "";
const workspace = mkdtempSync(path.join(tmpdir(), "finez-pg-test-"));
const data = path.join(workspace, "data");
const executable = (name) => path.join(pgBin, name + (process.platform === "win32" ? ".exe" : ""));
const run = (name, args) => execFileSync(executable(name), args, { windowsHide: true, encoding: "utf8", stdio: name === "pg_ctl" ? "ignore" : "pipe", timeout: 60_000 });
const port = await new Promise((resolve, reject) => {
  const listener = net.createServer(); listener.on("error", reject);
  listener.listen(0, "127.0.0.1", () => { const address = listener.address(); listener.close(() => resolve(address.port)); });
});
let started = false;
try {
  run("initdb", ["-D", data, "-A", "trust", "-U", "postgres", "-E", "UTF8", "--locale=C", "--no-sync"]);
  run("pg_ctl", ["-D", data, "-l", path.join(workspace, "postgres.log"), "-o", `-h 127.0.0.1 -p ${port}`, "-w", "start"]);
  started = true;
  const args = ["-X", "-h", "127.0.0.1", "-p", String(port), "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1"];
  for (const file of ["tests/database-bootstrap.sql", ...readdirSync(path.join(root, "supabase/migrations")).filter((name) => name.endsWith(".sql")).sort().map((name) => `supabase/migrations/${name}`), "tests/database.sql", "tests/financial-database.sql"]) {
    run("psql", [...args, "-f", path.join(root, file)]);
    console.log(`PASS ${file}`);
  }
  run("psql", [...args, "-f", path.join(root, "tests/financial-concurrency.sql")]);
  const sid = "b0000000-0000-4000-8000-000000000001";
  const cid = "d0000000-0000-4000-8000-000000000001";
  const concurrent = (action, data) => new Promise((resolve, reject) => {
    const sql = `select set_config('request.jwt.claim.sub','a0000000-0000-4000-8000-000000000002',false); set role authenticated;
      select public.financial_command('${sid}','${action}','${JSON.stringify(data)}');`;
    execFile(executable("psql"), [...args, "-c", sql], { windowsHide: true, encoding: "utf8", timeout: 15_000 }, (error, stdout, stderr) => {
      if (error && !stderr.includes("crédito disponible") && !stderr.includes("No hay obligaciones exigibles")) return reject(new Error(stderr));
      resolve({ ok: !error, stdout, stderr });
    });
  });
  const saleInput = { customer_id: cid, purchased_at: "2026-08-02T10:30:00-05:00", payment_mode: "SINGLE", down_payment: "0", installments_count: 1,
    items: [{ product_id: "e0000000-0000-4000-8000-000000000001", quantity: "1" }] };
  const sales = await Promise.all([1, 2].map((i) => concurrent("sale", { ...saleInput, id: `f0000000-0000-4000-8000-00000000000${i}` })));
  assert.equal(sales.filter((r) => r.ok).length, 1, "dos ventas simultáneas no pueden superar el cupo");
  const paymentInput = { customer_id: cid, payment_date: "2026-08-25", amount: "60", method: "CASH" };
  const payments = await Promise.all([1, 2].map((i) => concurrent("payment", { ...paymentInput, idempotency_key: `f1000000-0000-4000-8000-00000000000${i}` })));
  assert.equal(payments.filter((r) => r.ok).length, 1, "dos cobros simultáneos no pueden cancelar dos veces");
  const winningKey = payments.findIndex((r) => r.ok) + 1;
  const replay = await concurrent("payment", { ...paymentInput, idempotency_key: `f1000000-0000-4000-8000-00000000000${winningKey}` });
  assert.equal(replay.ok, true, "reintento del cobro conserva su resultado");
  const counts = run("psql", [...args, "-tA", "-c", "select (select count(*) from public.credit_sale)||','||(select count(*) from public.payment)||','||(select sum(amount) from public.payment_allocations)"]).trim();
  assert.equal(counts, "1,1,60.00");
  console.log("PASS concurrencia real: cupo, doble cobro e idempotencia entre conexiones independientes");
  console.log("PostgreSQL: migraciones, casos A/B del informe, CRUD, historia, cortes, RLS y concurrencia verificados. Supabase remoto no modificado.");
} catch (error) {
  console.error(error.stderr?.toString() || error.message);
  process.exitCode = 1;
} finally {
  if (started) run("pg_ctl", ["-D", data, "-m", "fast", "-w", "stop"]);
  if (path.dirname(workspace) === path.resolve(tmpdir()) && path.basename(workspace).startsWith("finez-pg-test-")) {
    rmSync(workspace, { recursive: true, force: true });
  }
}

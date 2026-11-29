import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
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
  for (const file of ["tests/database-bootstrap.sql", "supabase/migrations/202611290001_identity_stores.sql", "tests/database.sql"]) {
    run("psql", [...args, "-f", path.join(root, file)]);
    console.log(`PASS ${file}`);
  }
  console.log("PostgreSQL: migración, trigger atómico, reintentos, estados, contextos y aislamiento RLS verificados. Auth Supabase externo no ejecutado.");
} catch (error) {
  console.error(error.stderr?.toString() || error.message);
  process.exitCode = 1;
} finally {
  if (started) run("pg_ctl", ["-D", data, "-m", "fast", "-w", "stop"]);
  if (path.dirname(workspace) === path.resolve(tmpdir()) && path.basename(workspace).startsWith("finez-pg-test-")) {
    rmSync(workspace, { recursive: true, force: true });
  }
}

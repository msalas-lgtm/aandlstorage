// Creates (or resets) an admin or manager login and prints a generated password.
// Usage: node scripts/create-admin-user.mjs someone@example.com "Their Name" [admin|manager]     (role defaults to admin)
// Run supabase/schema-phase2.sql in Supabase first (it creates the admin_users table), and supabase/schema-phase8.sql
// to add roles. Clients (customers) are not created here: add them on the Users & Roles page or under Customers.
import fs from "node:fs";
import { randomBytes, randomInt, scryptSync } from "node:crypto";

const email = (process.argv[2] ?? "").trim().toLowerCase();
const name = (process.argv[3] ?? "").trim();
const role = (process.argv[4] ?? "admin").trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !["admin", "manager"].includes(role)) {
  console.error('Usage: node scripts/create-admin-user.mjs someone@example.com "Their Name" [admin|manager]');
  process.exit(1);
}

const env = {
  ...Object.fromEntries(
    fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#"))
      .map((l) => [l.split("=")[0].trim(), l.slice(l.indexOf("=") + 1).trim()]),
  ),
  ...process.env,
};
const sqlite = (env.DATABASE_DRIVER ?? "").trim().toLowerCase() === "sqlite";

// Same format the website uses to check passwords: scrypt$<salt>$<hash>.
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const password = Array.from({ length: 16 }, () => alphabet[randomInt(alphabet.length)]).join("");
const salt = randomBytes(16).toString("hex");
const passwordHash = `scrypt$${salt}$${scryptSync(password, salt, 64).toString("hex")}`;

if (sqlite) {
  // Self-hosted: write straight into the SQLite file (the same one the site uses).
  const { DatabaseSync } = await import("node:sqlite");
  const path = await import("node:path");
  const file = path.resolve(env.SQLITE_PATH || "data/aandlstorage.db");
  const db = new DatabaseSync(file);
  db.exec(fs.readFileSync(path.join("sqlite", "schema.sql"), "utf8"));
  // A data file made before roles existed has no role column yet: add it (the site does the same when it starts).
  if (!db.prepare('pragma table_info("admin_users")').all().some((column) => column.name === "role")) {
    db.exec("alter table admin_users add column role text not null default 'admin' check (role in ('admin', 'manager'))");
  }
  db.prepare(
    "insert into admin_users (email, name, password_hash, disabled, role) values (?, ?, ?, 0, ?) on conflict (email) do update set name = excluded.name, password_hash = excluded.password_hash, disabled = 0, role = excluded.role",
  ).run(email, name, passwordHash, role);
  console.log(`${role === "manager" ? "Manager" : "Admin"} account ready for ${email} (SQLite: ${file})`);
  console.log(`Password: ${password}`);
  console.log("Sign in at /admin/login with that email and password. Keep the password private.");
  process.exit(0);
}

const base = env.SUPABASE_URL.replace(/\/$/, "");
const headers = { apikey: env.SUPABASE_SECRET_KEY, Authorization: `Bearer ${env.SUPABASE_SECRET_KEY}`, "Content-Type": "application/json" };
const send = (row) =>
  fetch(`${base}/rest/v1/admin_users?on_conflict=email`, {
    method: "POST",
    headers: { ...headers, Prefer: "resolution=merge-duplicates,return=representation" },
    body: JSON.stringify([row]),
  });
let res = await send({ email, name, password_hash: passwordHash, disabled: false, role });
if (!res.ok && role === "admin" && /role/i.test(await res.clone().text())) {
  // The database doesn't have the role column yet (supabase/schema-phase8.sql). Admins don't need it.
  res = await send({ email, name, password_hash: passwordHash, disabled: false });
}
if (!res.ok) {
  const body = await res.text();
  console.error(`Couldn't create the account: ${res.status} ${body}`);
  if (/role/i.test(body)) console.error("Run supabase/schema-phase8.sql in the Supabase SQL editor first (it adds roles).");
  process.exit(1);
}
console.log(`${role === "manager" ? "Manager" : "Admin"} account ready for ${email}`);
console.log(`Password: ${password}`);
console.log("Sign in at /admin/login with that email and password. Keep the password private.");

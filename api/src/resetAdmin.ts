import "dotenv/config";
import { asc, eq } from "drizzle-orm";
import { db, sql } from "./db.js";
import { hashPassword } from "./passwords.js";
import { sessions, users } from "./schema.js";

const username = process.env.ADMIN_USERNAME?.trim() ?? "admin";
const password = process.env.ADMIN_PASSWORD ?? "";
if (!username || username.length > 80 || !password || password.length > 200) {
  throw new Error("Set a valid ADMIN_USERNAME and ADMIN_PASSWORD in api.env before resetting the account.");
}

try {
  const accounts = await db.select({ id: users.id }).from(users).orderBy(asc(users.id)).limit(2);
  if (accounts.length > 1) {
    throw new Error("More than one account exists; choose the account to reset manually.");
  }

  const passwordHash = await hashPassword(password);
  if (accounts.length === 0) {
    await db.insert(users).values({ username, passwordHash });
  } else {
    const id = accounts[0].id;
    await db.transaction(async (tx) => {
      await tx.update(users).set({ username, passwordHash }).where(eq(users.id, id));
      await tx.delete(sessions).where(eq(sessions.userId, id));
    });
  }
  console.log(`Admin account is ready: ${username}`);
} finally {
  await sql.end();
}

// Creates (or promotes) the admin account. Run once: npm run seed:admin
// Admins are NEVER created through public sign-up.
import { assertEnv } from "../src/config/env.js";
import { connectDB, getDb } from "../src/config/db.js";
import { getAuth } from "../src/auth/auth.js";

assertEnv();
const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first");
  process.exit(1);
}

await connectDB();
const users = getDb().collection("users");

let user = await users.findOne({ email: ADMIN_EMAIL.toLowerCase() });
if (!user) {
  await getAuth().api.signUpEmail({ body: { name: ADMIN_NAME || "GlamSlot Admin", email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
}
await users.updateOne({ email: ADMIN_EMAIL.toLowerCase() }, { $set: { role: "admin", isBlocked: false } });
console.log(`Admin ready: ${ADMIN_EMAIL}`);
process.exit(0);

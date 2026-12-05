// Prints the .env.local lines for the admin login.
//   pnpm hash-password "your-password"
// The hash is base64-encoded so `$` characters survive .env variable expansion.

import { randomBytes } from "node:crypto";

import bcrypt from "bcryptjs";

async function main() {
  const password = process.argv[2];
  if (!password || password.length < 8) {
    console.error(
      'Usage: pnpm hash-password "<password>"  (at least 8 characters)',
    );
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 12);
  console.log(`ADMIN_PASSWORD_HASH=${Buffer.from(hash).toString("base64")}`);
  console.log("");
  console.log("# If you don't have a session secret yet:");
  console.log(`SESSION_SECRET=${randomBytes(32).toString("base64")}`);
}

void main();

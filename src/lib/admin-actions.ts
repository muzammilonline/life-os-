import "server-only";

import type { FormState } from "@/lib/validation";

/** Runs a DB write; a thrown error becomes a generic form message. */
export async function attemptWrite(
  write: () => Promise<void>,
): Promise<FormState | "ok"> {
  try {
    await write();
    return "ok";
  } catch (error) {
    console.error("[admin] write failed", error);
    return { message: "Couldn't save. Please check the values and try again." };
  }
}

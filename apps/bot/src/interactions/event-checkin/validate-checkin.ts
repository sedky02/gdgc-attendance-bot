import { CheckinEmailSchema, CheckinNameSchema } from "@meeting-system/contracts";

type CheckinValidation = { ok: true; name: string; email: string } | { ok: false; problems: string[] };

/**
 * The API rejects bad input with a validation error that has no readable
 * message, so the same schemas are applied here to tell the person exactly
 * what to fix.
 */
export function validateCheckinInput(rawName: string, rawEmail: string): CheckinValidation {
  const name = CheckinNameSchema.safeParse(rawName);
  const email = CheckinEmailSchema.safeParse(rawEmail);

  if (name.success && email.success) {
    return { ok: true, name: name.data, email: email.data };
  }

  const problems: string[] = [];
  if (!name.success) problems.push(name.error.issues[0].message);
  if (!email.success) problems.push(email.error.issues[0].message);
  return { ok: false, problems };
}

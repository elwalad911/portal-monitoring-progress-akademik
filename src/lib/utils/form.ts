/**
 * Helper kecil untuk menerjemahkan error validasi zod / server action
 * menjadi pesan per-field untuk form inline.
 */

export function zodFieldErrors(
  issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>
): Record<string, string> {
  const result: Record<string, string> = {};

  for (const issue of issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !result[key]) {
      result[key] = issue.message;
    }
  }

  return result;
}

export interface ActionResult {
  success?: boolean;
  error?: string;
  details?: {
    formErrors?: string[];
    fieldErrors?: Record<string, string[] | undefined>;
  };
}

export function serverFieldErrors(
  details: ActionResult["details"]
): Record<string, string> {
  const result: Record<string, string> = {};
  const fieldErrors = details?.fieldErrors;

  if (!fieldErrors) return result;

  for (const [key, messages] of Object.entries(fieldErrors)) {
    if (messages?.[0]) result[key] = messages[0];
  }

  return result;
}

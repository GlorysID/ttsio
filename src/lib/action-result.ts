/**
 * Expected (user-facing) server-action failures are RETURNED, not thrown:
 * Next.js redacts thrown messages in production builds.
 */
export interface ActionFail {
  ok: false;
  error: string;
}

export const fail = (error: string): ActionFail => ({ ok: false, error });

/** Client side: turn a returned failure back into an Error for existing catch blocks. */
export function unwrap<T>(result: T | ActionFail): T {
  if (typeof result === "object" && result !== null && "ok" in result && result.ok === false) {
    throw new Error((result as ActionFail).error);
  }
  return result as T;
}

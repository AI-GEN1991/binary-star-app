type Totals = Record<string, unknown> | null;
type Auth = { token: { email: string; email_verified: boolean } } | null;
export const MENTOR: NonNullable<Auth>;
export function allowed(what: string, on: { auth?: Auth; was?: Totals; now?: Totals }): boolean;

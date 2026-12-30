import { mentorEmail } from '../config';
/** The one account that may open the dashboard, with an address Google has checked. */
export const isAdmin = (u: { email: string | null; emailVerified: boolean }) => u.emailVerified && (u.email || '').toLowerCase() === mentorEmail();

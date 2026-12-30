export const MENTOR = 'Ashwini';
/* The address for email drafts on the Contact page, stored backwards so scrapers do not find it as plain text.
   It must be put together while the app runs: the build tool would join two plain strings into one. */
const BACKWARDS = 'moc.liamg@19ruhtamhsa';
export const mentorEmail = () => Array.from(BACKWARDS).reverse().join('');

/* Links shown in the app. Leave one empty to hide it. */
export const YOUTUBE_URL = 'https://www.youtube.com/@91_ashu';
export const INSTAGRAM_URL = '';

/* Full practice: the price as people should read it, and a payment page (Razorpay, Instamojo or similar).
   While they are empty, students ask for access and the mentor opens it on the class dashboard. */
export const PLAN_PRICE = '';
export const PLAN_PAY_URL = '';

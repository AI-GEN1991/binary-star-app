export const MENTOR = 'Ashwini';
/* The address for email drafts on the Contact page, stored backwards so scrapers do not find it as plain text.
   It must be put together while the app runs: the build tool would join two plain strings into one. */
const BACKWARDS = 'moc.liamg@19ruhtamhsa';
export const mentorEmail = () => Array.from(BACKWARDS).reverse().join('');

/* The mentor's way in. Profiles have no password, so the published app leaves it out: only `npm run dev` has it.
   Turn it on for everyone only after real sign-in is added. */
export const MENTOR_ENTRY = import.meta.env.DEV;

/* Links shown in the app. Leave one empty to hide it. YouTube is on the You page, in the Subscribe buttons and on the page of our posts; Instagram is in the footer. */
export const YOUTUBE_URL = 'https://www.youtube.com/@91_ashu';
export const INSTAGRAM_URL = 'https://www.instagram.com/monkey_mile/';

/* Nothing in the app is paid. Set this to true to sell the second half of the practice as "Full practice",
   once real sign-in and payment are ready. */
export const PAID_PRACTICE: boolean = false;

/* Full practice: the price as people should read it, and a payment page (Razorpay, Instamojo or similar).
   While they are empty, students ask for access and the mentor opens it on the class dashboard. */
export const PLAN_PRICE = '';
export const PLAN_PAY_URL = '';

/* Anonymous totals for better lessons (src/lib/insights.ts). The published app asks learners and counts only while COUNTING is true.
   On since 30 December 2026: the rules are published and the totals are set up. Set it to false to stop asking and counting. */
export const COUNTING: boolean = true;
/* The Firebase project of the site. A web key is public by design: the database rules and the allowed addresses protect the data. */
export const FIREBASE = { apiKey: 'AIzaSyCkMND7KgWiPiZ7LrXy9FLYtKLAKw0nC-I', authDomain: 'practice-minutes-worksheets.firebaseapp.com', projectId: 'practice-minutes-worksheets', appId: '1:66505241252:web:3bb838fa5b579f43ef6c31' };
/* `npm run dev` never touches the real totals: it talks to the practice server, `npm run totals`. */
export const INSIGHTS_API = import.meta.env.DEV ? 'http://localhost:8199/v1' : 'https://firestore.googleapis.com/v1';

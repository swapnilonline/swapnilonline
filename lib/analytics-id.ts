/**
 * Google Analytics 4 ID. It is public: every visitor's browser sees it. Only the live site counts visits unless
 * NEXT_PUBLIC_GA_ID is set, so tests and preview links stay out of the reports.
 */
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || (process.env.NEXT_PUBLIC_VERCEL_ENV === "production" ? "G-BM4KM2RCFW" : "");

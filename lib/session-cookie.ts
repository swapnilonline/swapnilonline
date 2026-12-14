/** No page script ever needs the sign-in cookie, so none can read it. Supabase leaves it readable unless told otherwise. */
export const SESSION_COOKIE = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };

import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { SESSION_COOKIE } from "@/lib/session-cookie";

/**
 * Keeps the Supabase session fresh and sends signed-out visitors to the sign-in page early.
 * This is a convenience only. Every page, action and route checks the session and permissions again on the server.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let response = NextResponse.next({ request }), signedIn = request.cookies.has("so_session");
  if (url && key) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (all) => {
          all.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          all.forEach(({ name, value, options }) => response.cookies.set(name, value, { ...options, ...SESSION_COOKIE }));
        },
      },
    });
    signedIn = !!(await supabase.auth.getClaims()).data?.claims;
  }
  if (!signedIn && /^\/(admin|portal)(\/|$)/.test(request.nextUrl.pathname)) {
    const to = request.nextUrl.clone();
    to.pathname = "/login"; to.search = `?next=${encodeURIComponent(request.nextUrl.pathname)}`;
    return NextResponse.redirect(to);
  }
  return response;
}
export const config = { matcher: ["/admin/:path*", "/portal/:path*", "/login/:path*"] };

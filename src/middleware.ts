import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { istFreigegeben } from "@/lib/allowed";
import { nutzerAusToken } from "@/lib/supabase/token";

const PUBLIC = ["/login", "/auth", "/einladung", "/api/feed", "/api/sync", "/api/lernlauf", "/manifest.webmanifest", "/icon", "/apple-icon", "/startbild", "/sw.js"];

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  // Login-Token hier prüfen (erneuert die Sitzung bei Bedarf), ohne jedes Mal bei Supabase nachzufragen
  const user = await nutzerAusToken(supabase).catch(() => null);
  const data = { user };
  const path = request.nextUrl.pathname;
  if (!data.user && !PUBLIC.some((p) => path.startsWith(p))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  // Eingeloggt, aber nicht freigegeben: abmelden
  if (data.user && !istFreigegeben(data.user) && !path.startsWith("/api/feed") && !path.startsWith("/api/sync") && !path.startsWith("/api/lernlauf")) {
    await supabase.auth.signOut();
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "?status=fehler";
    const r = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

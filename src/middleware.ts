import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const ROLE_HOME_MAP: Record<string, string> = {
  super_admin: "/admin",
  ustadz: "/ustadz",
  santri: "/santri",
  wali_santri: "/wali",
};

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet: { name: string; value: string; options: any }[]) => {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;

  // 1. Proteksi rute terautentikasi
  const isProtectedRoute = Object.values(ROLE_HOME_MAP).some((prefix) =>
    pathname.startsWith(prefix)
  );

  if (!user && isProtectedRoute) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // 2. Validasi otorisasi Role terhadap Prefix URL
  if (user && (isProtectedRoute || pathname === "/login")) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const userRole = profile?.role || "santri";
    const allowedPrefix = ROLE_HOME_MAP[userRole];

    if (pathname === "/login" || !pathname.startsWith(allowedPrefix)) {
      return NextResponse.redirect(new URL(allowedPrefix, request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/ustadz/:path*",
    "/santri/:path*",
    "/wali/:path*",
    "/login",
  ],
};
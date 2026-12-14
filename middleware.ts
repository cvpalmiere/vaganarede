import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const ROTA_POR_TIPO: Record<string, string> = {
  "/candidato": "CANDIDATO",
  "/empresa": "EMPRESA",
  "/rh": "EMPRESA_RH",
  "/admin": "ADMIN",
};

const ORIGENS_PERMITIDAS = ["vagasnarede.com.br", "www.vagasnarede.com.br"];

export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/")) {
    const origem = request.headers.get("origin");
    if (origem) {
      try {
        const host = new URL(origem).hostname;
        if (host !== "localhost" && !ORIGENS_PERMITIDAS.includes(host)) {
          return NextResponse.json({ erro: "Origem nao permitida" }, { status: 403 });
        }
      } catch {
        return NextResponse.json({ erro: "Origem invalida" }, { status: 403 });
      }
    }
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet: { name: string; value: string; options: CookieOptions }[]) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // getSession() le o token local (JWT), sem chamada de rede - nao falha por lentidao do Supabase.
  // So usamos getUser() (que valida contra o servidor) quando ja existe uma sessao local, como reforco;
  // se essa segunda checagem falhar por erro de rede (nao por token invalido), confiamos na sessao local
  // em vez de deslogar o usuario por uma instabilidade momentanea do Supabase.
  const { data: { session } } = await supabase.auth.getSession();

  let usuarioValido = null;
  if (session?.user) {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      usuarioValido = error ? session.user : user;
    } catch {
      usuarioValido = session.user;
    }
  }

  const path = request.nextUrl.pathname;
  const prefixoProtegido = Object.keys(ROTA_POR_TIPO).find((p) => path.startsWith(p));

  if (prefixoProtegido) {
    let redirectUrl: string | null = null;

    if (!usuarioValido) {
      redirectUrl = "/login";
    } else {
      const tipoEsperado = ROTA_POR_TIPO[prefixoProtegido];
      const tipoReal = usuarioValido.app_metadata?.tipo_usuario;
      if (tipoReal !== tipoEsperado) {
        redirectUrl = "/";
      }
    }

    if (redirectUrl) {
      const redirectRes = NextResponse.redirect(new URL(redirectUrl, request.url));
      const setCookieHeaders = supabaseResponse.headers.getSetCookie();
      for (const header of setCookieHeaders) {
        redirectRes.headers.append("Set-Cookie", header);
      }
      return redirectRes;
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/candidato/:path*", "/api/:path*", "/empresa/:path*", "/rh/:path*", "/admin/:path*"],
};

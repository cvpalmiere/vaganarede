import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { prisma } from "@/lib/prisma";

// le a sessao a partir dos cookies - blindado contra instabilidade de rede do Supabase e do banco:
// getSession() e local (sem rede); getUser() e o banco sao tentados, mas uma falha neles
// nunca desloga o usuario por si so - caimos em fallbacks em vez de redirecionar pro login.
export async function getSessionUser() {
  const cookieStore = await cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: () => {},
      },
    }
  );

  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return null;

  let authUser = session.user;
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (!error && user) authUser = user;
  } catch {
    // mantem a sessao local se a validacao de rede falhar
  }

  try {
    const usuario = await prisma.usuario.findUnique({ where: { id: authUser.id } });
    if (usuario) return usuario;
  } catch {
    // banco instavel no momento - usa o fallback abaixo em vez de derrubar a sessao
  }

  const tipo = authUser.app_metadata?.tipo_usuario;
  if (!tipo) return null;
  return { id: authUser.id, email: authUser.email ?? "", tipo } as { id: string; email: string; tipo: string };
}

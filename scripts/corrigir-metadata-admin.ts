import { createClient } from "@supabase/supabase-js";
import ws from "ws";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false }, realtime: { transport: ws as unknown as never } }
);

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL!;
  const { data } = await supabaseAdmin.auth.admin.listUsers();
  const usuario = data.users.find((u) => u.email === email);
  if (!usuario) throw new Error("Admin nao encontrado no Supabase Auth: " + email);

  await supabaseAdmin.auth.admin.updateUserById(usuario.id, {
    app_metadata: { tipo_usuario: "ADMIN" },
  });

  console.log("app_metadata do Admin corrigido para:", email);
}

main().catch((e) => { console.error(e); process.exit(1); });

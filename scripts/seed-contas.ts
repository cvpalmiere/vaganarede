// USO EXCLUSIVO EM DEV - cria/atualiza as 4 contas de teste (Admin, Candidato, Empresa, Empresa RH),
// Empresa e Empresa RH ja nascem aprovadas. Idempotente: pode rodar quantas vezes quiser.
import { createClient } from "@supabase/supabase-js";
import ws from "ws";
import { prisma } from "../lib/prisma";
import { hashDocumento, encryptDocumento } from "../lib/crypto";
import { validarCnpj } from "../lib/cnpj";
import { validarCpf } from "../lib/cpf";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false }, realtime: { transport: ws as unknown as never } }
);

async function criarOuPegarUsuarioAuth(email: string, senha: string, tipo: string) {
  const { data: existente } = await supabaseAdmin.auth.admin.listUsers();
  const jaExiste = existente.users.find((u) => u.email === email);
  if (jaExiste) {
    await supabaseAdmin.auth.admin.updateUserById(jaExiste.id, { app_metadata: { tipo_usuario: tipo } });
    return jaExiste.id;
  }

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email, password: senha, email_confirm: true, app_metadata: { tipo_usuario: tipo },
  });
  if (error || !data.user) throw new Error("Falha ao criar usuario auth: " + email + " - " + error?.message);
  return data.user.id;
}

async function seedAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL!;
  const senha = process.env.SEED_ADMIN_SENHA!;
  const usuarioId = await criarOuPegarUsuarioAuth(email, senha, "ADMIN");

  await prisma.usuario.upsert({
    where: { id: usuarioId }, update: { tipo: "ADMIN" }, create: { id: usuarioId, email, tipo: "ADMIN" },
  });
  console.log("Admin pronto:", email);
}

async function seedCandidato() {
  const email = process.env.SEED_CANDIDATO_EMAIL!;
  const senha = process.env.SEED_CANDIDATO_SENHA!;
  const cpf = process.env.SEED_CANDIDATO_CPF!;

  if (!validarCpf(cpf)) throw new Error("SEED_CANDIDATO_CPF invalido: " + cpf);

  const usuarioId = await criarOuPegarUsuarioAuth(email, senha, "CANDIDATO");

  await prisma.usuario.upsert({
    where: { id: usuarioId }, update: { tipo: "CANDIDATO" }, create: { id: usuarioId, email, tipo: "CANDIDATO" },
  });

  await prisma.candidato.upsert({
    where: { usuarioId },
    update: {},
    create: {
      usuarioId,
      nomeCompleto: "Candidato Teste Seed",
      cpfHash: hashDocumento(cpf),
      cpfCriptografado: encryptDocumento(cpf),
      telefone: "61988887777",
      cidade: "Brasilia",
      latitude: 0,
      longitude: 0,
    },
  });
  console.log("Candidato de teste pronto:", email);
}

async function seedEmpresa() {
  const email = process.env.SEED_EMPRESA_EMAIL!;
  const senha = process.env.SEED_EMPRESA_SENHA!;
  const cnpj = process.env.SEED_EMPRESA_CNPJ!;

  if (!validarCnpj(cnpj)) throw new Error("SEED_EMPRESA_CNPJ invalido: " + cnpj);

  const usuarioId = await criarOuPegarUsuarioAuth(email, senha, "EMPRESA");

  await prisma.usuario.upsert({
    where: { id: usuarioId }, update: { tipo: "EMPRESA" }, create: { id: usuarioId, email, tipo: "EMPRESA" },
  });

  await prisma.empresa.upsert({
    where: { usuarioId },
    update: { aprovado: true },
    create: {
      usuarioId,
      razaoSocial: "Empresa Teste LTDA",
      cnpjHash: hashDocumento(cnpj),
      cnpjCriptografado: encryptDocumento(cnpj),
      cidade: "Brasilia",
      aprovado: true,
    },
  });
  console.log("Empresa de teste pronta:", email);
}

async function seedEmpresaRh() {
  const email = process.env.SEED_EMPRESA_RH_EMAIL!;
  const senha = process.env.SEED_EMPRESA_RH_SENHA!;
  const cnpj = process.env.SEED_EMPRESA_RH_CNPJ!;

  if (!validarCnpj(cnpj)) throw new Error("SEED_EMPRESA_RH_CNPJ invalido: " + cnpj);

  const usuarioId = await criarOuPegarUsuarioAuth(email, senha, "EMPRESA_RH");

  await prisma.usuario.upsert({
    where: { id: usuarioId }, update: { tipo: "EMPRESA_RH" }, create: { id: usuarioId, email, tipo: "EMPRESA_RH" },
  });

  await prisma.empresaRh.upsert({
    where: { usuarioId },
    update: { aprovado: true },
    create: {
      usuarioId,
      razaoSocial: "Agencia RH Teste LTDA",
      cnpjHash: hashDocumento(cnpj),
      cnpjCriptografado: encryptDocumento(cnpj),
      aprovado: true,
    },
  });
  console.log("Empresa de RH de teste pronta:", email);
}

async function main() {
  await seedAdmin();
  await seedCandidato();
  await seedEmpresa();
  await seedEmpresaRh();
  console.log("Seed concluido.");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());


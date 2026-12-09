import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hashDocumento, encryptDocumento } from "@/lib/crypto";
import { validarCnpj } from "@/lib/cnpj";

async function empresaRhAprovada(usuarioId: string) {
  const empresaRh = await prisma.empresaRh.findUnique({ where: { usuarioId } });
  if (!empresaRh || !empresaRh.aprovado) return null;
  return empresaRh;
}

export async function GET() {
  const usuario = await getSessionUser();
  if (!usuario || usuario.tipo !== "EMPRESA_RH") {
    return NextResponse.json({ erro: "Nao autorizado" }, { status: 401 });
  }

  const empresaRh = await empresaRhAprovada(usuario.id);
  if (!empresaRh) return NextResponse.json({ erro: "Cadastro ainda nao aprovado" }, { status: 403 });

  const empresasCliente = await prisma.empresa.findMany({
    where: { empresaRhId: empresaRh.id },
    include: { _count: { select: { vagas: true } } },
    orderBy: { criadoEm: "desc" },
  });

  return NextResponse.json({ empresasCliente });
}

const schema = z.object({
  razaoSocial: z.string().min(2),
  cnpj: z.string().min(14),
  cidade: z.string().min(2),
});

export async function POST(request: Request) {
  const usuario = await getSessionUser();
  if (!usuario || usuario.tipo !== "EMPRESA_RH") {
    return NextResponse.json({ erro: "Nao autorizado" }, { status: 401 });
  }

  const empresaRh = await empresaRhAprovada(usuario.id);
  if (!empresaRh) return NextResponse.json({ erro: "Cadastro ainda nao aprovado" }, { status: 403 });

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ erro: "Dados invalidos", detalhes: parsed.error.flatten() }, { status: 400 });
  }

  if (!validarCnpj(parsed.data.cnpj)) {
    return NextResponse.json({ erro: "CNPJ invalido" }, { status: 400 });
  }

  try {
    const empresaCliente = await prisma.empresa.create({
      data: {
        razaoSocial: parsed.data.razaoSocial,
        cnpjHash: hashDocumento(parsed.data.cnpj),
        cnpjCriptografado: encryptDocumento(parsed.data.cnpj),
        cidade: parsed.data.cidade,
        empresaRhId: empresaRh.id,
        aprovado: true,
      },
    });
    return NextResponse.json({ ok: true, empresaCliente });
  } catch {
    return NextResponse.json({ erro: "CNPJ ja cadastrado" }, { status: 409 });
  }
}

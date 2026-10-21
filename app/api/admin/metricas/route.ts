import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const usuario = await getSessionUser();
  if (!usuario || usuario.tipo !== "ADMIN") {
    return NextResponse.json({ erro: "Nao autorizado" }, { status: 401 });
  }

  const [
    totalCandidatos,
    totalEmpresas,
    totalEmpresasRh,
    totalVagasAtivas,
    totalCandidaturas,
    empresasAprovadas,
    empresasPendentes,
    empresasRhAprovadas,
    empresasRhPendentes,
  ] = await Promise.all([
    prisma.candidato.count(),
    prisma.empresa.count(),
    prisma.empresaRh.count(),
    prisma.vaga.count({ where: { status: "ATIVA" } }),
    prisma.candidatura.count(),
    prisma.empresa.count({ where: { aprovado: true } }),
    prisma.empresa.count({ where: { aprovado: false } }),
    prisma.empresaRh.count({ where: { aprovado: true } }),
    prisma.empresaRh.count({ where: { aprovado: false } }),
  ]);

  return NextResponse.json({
    totalCandidatos,
    totalEmpresas,
    totalEmpresasRh,
    totalVagasAtivas,
    totalCandidaturas,
    empresasAprovadas,
    empresasPendentes,
    empresasRhAprovadas,
    empresasRhPendentes,
  });
}

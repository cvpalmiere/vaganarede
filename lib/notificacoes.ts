import "server-only";
import { prisma } from "@/lib/prisma";

type TipoEvento = "NOVA_CANDIDATURA" | "MUDANCA_STATUS" | "VAGA_COMPATIVEL";

const TEMPLATES: Record<TipoEvento, (dados: Record<string, string>) => { titulo: string; mensagem: string }> = {
  NOVA_CANDIDATURA: (d) => ({
    titulo: "Nova candidatura recebida",
    mensagem: `Voce se candidatou para ${d.tituloVaga}${d.empresa ? " em " + d.empresa : ""}.`,
  }),
  MUDANCA_STATUS: (d) => ({
    titulo: "Status da candidatura atualizado",
    mensagem: `Sua candidatura para ${d.tituloVaga} agora esta: ${d.status}.`,
  }),
  VAGA_COMPATIVEL: (d) => ({
    titulo: "Nova vaga compativel com seu perfil",
    mensagem: `${d.tituloVaga} em ${d.empresa} tem ${d.score}% de compatibilidade com voce.`,
  }),
};

export async function criarNotificacao(
  candidatoId: string,
  tipo: TipoEvento,
  dados: Record<string, string>,
  canal: "PUSH" | "WHATSAPP" | "EMAIL" = "EMAIL"
) {
  const { titulo, mensagem } = TEMPLATES[tipo](dados);

  return prisma.notificacao.create({
    data: { candidatoId, canal, titulo, mensagem },
  });
}

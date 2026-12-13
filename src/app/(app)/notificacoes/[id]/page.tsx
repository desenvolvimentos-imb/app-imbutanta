import { notFound, redirect } from "next/navigation";
import { exigirAcesso } from "@/lib/auth/sessao";
import { abrirNotificacao } from "@/lib/notificacoes/consultas";

// Abrir uma notificação: marca como lido e leva à tela relacionada. Notificação que não existe, é de outra pessoa ou já não está visível (conteúdo retirado,
// saída do ministério) mostra a tela padrão de "não disponível". O destino é só um caminho do próprio app (o banco recusa outro formato).
export default async function PaginaNotificacao({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirAcesso(`/notificacoes/${id}`);
  const link = await abrirNotificacao(id);
  if (!link) notFound();
  redirect(link);
}

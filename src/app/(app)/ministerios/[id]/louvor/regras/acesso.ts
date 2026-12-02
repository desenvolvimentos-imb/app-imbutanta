// Acesso às telas e ações das regras do Louvor (006). TODA página e ação de `regras/` passa por aqui:
// só gestor (líder do Louvor ou administrador) de um ministério com regras; os demais recebem "não
// encontrado" sem revelar nada. O banco barra de qualquer forma (funções SQL exigem gestor).
import { notFound } from "next/navigation";
import { exigirAcesso } from "@/lib/auth/sessao";
import { type ConjuntoDeRegras, lerConjuntoRegras, ministerioTemGeracao } from "@/lib/louvor/dados";
import { obterMinisterio, type Ministerio } from "@/lib/ministerios/consultas";

export type ContextoDeRegras = { ministerio: Ministerio; conjunto: ConjuntoDeRegras };

/** `rota` é o caminho atual (para voltar depois do login). Chama `notFound()` para quem não pode. */
export async function carregarRegras(id: string, rota: string): Promise<ContextoDeRegras> {
  await exigirAcesso(rota);
  const ministerio = await obterMinisterio(id);
  if (!ministerio || !(await ministerioTemGeracao(ministerio.id))) notFound();
  const conjunto = await lerConjuntoRegras(ministerio.id);
  if (!conjunto) notFound();
  return { ministerio, conjunto };
}

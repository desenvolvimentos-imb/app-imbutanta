// Tradução dos erros do banco para as telas de estudos. Três códigos já existiam nas funcionalidades
// anteriores com texto de outro assunto (`nao_encontrado` falava de pessoa, `transicao_invalida` de conta e
// `ministerio_inativo` de ministério em geral); aqui ganham o texto certo, e o resto segue `traduzirErro`.
import { traduzirErro } from "@/lib/auth/mensagens-erro";

type ErroLike = { code?: string; message?: string; status?: number; details?: string } | Error | null | undefined;

const PROPRIAS: Record<string, string> = {
  // Histórico de atividades (029): o registro falhou, então a ação inteira foi desfeita.
  historico_falhou: "Não foi possível registrar esta ação no histórico, então ela não foi feita. Tente de novo.",
  nao_encontrado: "Estudo não encontrado.",
  transicao_invalida: "Esta ação não é possível na situação atual do estudo.",
  ministerio_inativo: "O ministério deste estudo está desativado. Não é possível publicá-lo nem desarquivá-lo.",
};

export function traduzirErroEstudo(erro: ErroLike): string {
  const codigo = (erro as { message?: string } | null | undefined)?.message;
  if (codigo && PROPRIAS[codigo]) return PROPRIAS[codigo];
  return traduzirErro(erro);
}

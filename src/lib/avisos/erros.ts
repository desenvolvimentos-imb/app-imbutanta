// Tradução dos erros do banco para as telas de avisos. Dois códigos já existiam nas
// funcionalidades anteriores com texto de outro assunto (`nao_encontrado` falava de pessoa e
// `transicao_invalida` de conta); aqui ganham o texto certo, e o resto segue `traduzirErro`.
import { traduzirErro } from "@/lib/auth/mensagens-erro";

type ErroLike = { code?: string; message?: string; status?: number; details?: string } | Error | null | undefined;

const PROPRIAS: Record<string, string> = {
  nao_encontrado: "Aviso não encontrado.",
  transicao_invalida: "Esta ação não é possível na situação atual do aviso.",
};

export function traduzirErroAviso(erro: ErroLike): string {
  const codigo = (erro as { message?: string } | null | undefined)?.message;
  if (codigo && PROPRIAS[codigo]) return PROPRIAS[codigo];
  return traduzirErro(erro);
}

// Tradução dos erros do banco para as telas de informativos. Dois códigos já existiam nas
// funcionalidades anteriores com texto de outro assunto (`nao_encontrado` falava de pessoa e
// `transicao_invalida` de conta); aqui ganham o texto certo, e o resto segue `traduzirErro`.
import { traduzirErro } from "@/lib/auth/mensagens-erro";

type ErroLike = { code?: string; message?: string; status?: number; details?: string } | Error | null | undefined;

const PROPRIAS: Record<string, string> = {
  nao_encontrado: "Informativo não encontrado.",
  transicao_invalida: "Esta ação não é possível na situação atual do informativo.",
};

export function traduzirErroInformativo(erro: ErroLike): string {
  const codigo = (erro as { message?: string } | null | undefined)?.message;
  if (codigo && PROPRIAS[codigo]) return PROPRIAS[codigo];
  return traduzirErro(erro);
}

// Que forma de esqueleto combina com cada tela de destino (funcionalidade 023). O esqueleto NÃO é um `loading.tsx` por rota: um
// `loading.tsx` faria o Next responder 200 em telas que respondem 404 (acesso negado, item inexistente), e os testes de acesso exigem
// o 404 de verdade (ver o teste da página pública). Em vez disso, o esqueleto é desenhado no navegador, na área de conteúdo, quando a
// navegação passa de ~150 ms, com a forma deduzida do ENDEREÇO de destino (função pura, testada). Telas fora da lista são "lista de cartões".
export type FormaDoEsqueleto = "cartoes" | "tabela" | "leitura" | "formulario" | "numeros";

const ID = "[^/]+";
// A primeira regra que casar vence; as mais específicas vêm antes.
const REGRAS: Array<[RegExp, FormaDoEsqueleto]> = [
  [/^\/relatorios$/, "numeros"],
  [/^\/historico$/, "cartoes"],
  [/^\/historico\/[^/]+$/, "leitura"],
  [/^\/usuarios$/, "tabela"],
  [/^\/(conta|meus-dados)(\/|$)/, "formulario"],
  [new RegExp(`^/ministerios/(novo|${ID}/(escalas|disponibilidade)/nova|${ID}/louvor/(regras/(editar|nova|importar|exportar|publicar|testar)|gerar))`), "formulario"],
  [new RegExp(`^/ministerios/${ID}/(equipe|resultado)`), "tabela"], // 027: a Equipe é uma lista de pessoas
  [new RegExp(`^/ministerios/${ID}/ajustes`), "formulario"],
  [new RegExp(`^/estudos/${ID}/quiz`), "formulario"],
  [new RegExp(`^/estudos/gerenciar/(novo|${ID})(/|$)`), "formulario"],
  [new RegExp(`^/estudos/trilhas/gerenciar/(novo|${ID})(/|$)`), "formulario"],
  [new RegExp(`^/estudos/trilhas/(?!gerenciar$)${ID}$`), "leitura"],
  [new RegExp(`^/estudos/(?!arquivados$|gerenciar$|meu-progresso$|trilhas$)${ID}$`), "leitura"],
  [new RegExp(`^/avisos/gerenciar/(novo|${ID})(/|$)`), "formulario"],
  [new RegExp(`^/avisos/(?!arquivados$|gerenciar$)${ID}$`), "leitura"],
  // Agenda (024): gestão é tabela; novo e editar são formulário; o detalhe do evento é leitura.
  [/^\/agenda\/gerenciar$/, "tabela"],
  [new RegExp(`^/agenda/gerenciar/(novo|${ID})$`), "formulario"],
  [new RegExp(`^/agenda/(?!gerenciar$)${ID}$`), "leitura"],
  // Cultos (031): a página do culto é leitura; a configuração é formulário.
  [/^\/cultos\/configuracao$/, "formulario"],
  [new RegExp(`^/cultos/(?!configuracao$|modelos$)${ID}$`), "leitura"],
  [new RegExp(`^/cultos/(modelos/${ID}|${ID}/(montar|musicas))$`), "formulario"],
  [new RegExp(`^/musicas/${ID}$`), "formulario"],
  [new RegExp(`^/notificacoes/${ID}$`), "leitura"],
  // Guia de instalação (025): passos para ler.
  [/^\/instalar$/, "leitura"],
  // Bíblia (030): leitura de capítulo.
  [/^\/biblia$/, "leitura"],
];

export function formaDoEsqueleto(caminho: string): FormaDoEsqueleto {
  const limpo = caminho.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  for (const [regra, forma] of REGRAS) if (regra.test(limpo)) return forma;
  return "cartoes";
}

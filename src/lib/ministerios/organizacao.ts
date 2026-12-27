// Organização do ministério em três abas (feature 027): decisões PURAS de tela, sem banco. Quem pode ver ou alterar cada coisa
// continua sendo decidido pelo banco; aqui só se escolhe o que mostrar com o que a tela já leu. Esconder não é segurança.

export type ContextoDoMinisterio = {
  /** Administrador, ou líder DESTE ministério. */
  gere: boolean;
  participa: boolean;
  ativo: boolean;
  /** Ministério com regras de geração de escalas (hoje, o Louvor). */
  temGeracao: boolean;
  ehAdmin: boolean;
};

export type IdDaAba = "escalas" | "equipe" | "ajustes";

/** Abas que a pessoa vê. Quem não participa nem gere não vê aba nenhuma (só "Participar"). Ajustes é só de quem gere. */
export function abasVisiveis(c: Pick<ContextoDoMinisterio, "gere" | "participa">): IdDaAba[] {
  if (!c.gere && !c.participa) return [];
  return c.gere ? ["escalas", "equipe", "ajustes"] : ["escalas", "equipe"];
}

/** Ministério com ao menos uma função no culto (035): a sua primeira aba é "Cultos", e não "Escalas". */
export const temFuncaoNoCulto = (m: { ativo: boolean; serve_no_culto: boolean; organiza_culto: boolean; cuida_das_musicas: boolean }): boolean =>
  m.ativo && (m.serve_no_culto || m.organiza_culto || m.cuida_das_musicas);

export type Atencao = { vagasAbertas: number; pedidos: number; consultasAbertas: number };
export type ItemDeAtencao = { id: "vagas" | "pedidos" | "consultas"; quantidade: number; texto: string };

const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios.replace("{n}", String(n)));

/** Itens da faixa de atenção: só os que têm algo a resolver (nunca "0"). Pedidos e consultas só para quem gere. */
export function itensDeAtencao(a: Atencao, gere: boolean): ItemDeAtencao[] {
  const itens: ItemDeAtencao[] = [];
  if (a.vagasAbertas > 0) itens.push({ id: "vagas", quantidade: a.vagasAbertas, texto: plural(a.vagasAbertas, "1 escala com vaga aberta", "{n} escalas com vaga aberta") });
  if (gere && a.pedidos > 0) itens.push({ id: "pedidos", quantidade: a.pedidos, texto: plural(a.pedidos, "1 pedido de entrada", "{n} pedidos de entrada") });
  if (gere && a.consultasAbertas > 0)
    itens.push({ id: "consultas", quantidade: a.consultasAbertas, texto: plural(a.consultasAbertas, "1 consulta de disponibilidade aberta", "{n} consultas de disponibilidade abertas") });
  return itens;
}

/** Nomes das funções em que a pessoa é apta, as principais primeiro. Vazio: a tela mostra "Sem aptidões". */
export function etiquetasDeAptidao(
  aptidoes: { funcao_id: string; tipo: "principal" | "secundaria" }[],
  funcoes: { id: string; nome: string }[],
): string[] {
  const nomes = new Map(funcoes.map((f) => [f.id, f.nome]));
  return [...aptidoes]
    .sort((a, b) => Number(b.tipo === "principal") - Number(a.tipo === "principal"))
    .map((a) => nomes.get(a.funcao_id))
    .filter((n): n is string => Boolean(n));
}

export type SecaoDoPainel = "aptidoes" | "papel" | "remover" | "grupo" | "dependencias" | "excecoes" | "sexo";

/** Seções do painel da pessoa. Sem gestão ou com o ministério desativado não há painel de edição; grupo, dependências, exceções e sexo só com geração. */
export function secoesDoPainel(c: Pick<ContextoDoMinisterio, "gere" | "ativo" | "temGeracao">): SecaoDoPainel[] {
  if (!c.gere || !c.ativo) return [];
  const base: SecaoDoPainel[] = ["aptidoes", "papel", "remover"];
  return c.temGeracao ? [...base, "grupo", "dependencias", "excecoes", "sexo"] : base;
}

/** A consulta aberta de data mais tardia (a "mais recente"); empate: a primeira da lista. `null` sem consulta aberta. */
export function consultaPreEscolhida<T extends { id: string; aberta: boolean; primeira_data: string | null }>(consultas: T[]): string | null {
  let melhor: T | null = null;
  for (const c of consultas) {
    if (!c.aberta) continue;
    if (!melhor || (c.primeira_data ?? "") > (melhor.primeira_data ?? "")) melhor = c;
  }
  return melhor?.id ?? null;
}

/** Telefone formatado e link do WhatsApp por pessoa: só chega a quem decide (o banco entrega apenas a eles). */
export type ContatoDaEquipe = { telefone: string | null; whatsapp: string | null };

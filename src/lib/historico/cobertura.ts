// COBERTURA DO HISTÓRICO DE ATIVIDADES (feature 029, ADR 0039): a lista ÚNICA, no repositório, de como cada tabela do esquema `public` entra no histórico.
// Todas as tabelas aparecem aqui, em um de três tratamentos:
//   * registrada: gatilho próprio (`historico_cobrir`), com a área do app;
//   * no_pai: a mudança aparece no registro da tabela-pai ("alterou o conteúdo");
//   * nao_registrada: sem gatilho, com o MOTIVO.
// O teste `tests/integration/historico-cobertura.test.ts` compara este arquivo com o catálogo do banco (tabelas e gatilhos) e FALHA se uma tabela nova não estiver
// aqui, ou se o tratamento daqui não bater com os gatilhos, de modo que nenhuma funcionalidade futura nasce sem histórico.
//
// REGRA PARA QUEM CRIA UMA FUNCIONALIDADE (também em `docs/estrutura.md`, no `CONTRIBUTING.md`): tabela nova no `public` → no MESMO PR, ligue o histórico com
// `select public.historico_cobrir(...)` na migração (ou `historico_cobrir_filho`) e acrescente a linha aqui; ou marque "nao_registrada" com o motivo. Ação que
// muda o estado sem passar por uma tabela coberta (ex.: entrar, baixar uma planilha) entra em `ACOES_EXPLICITAS`. Contrato: specs/029-historico-atividades/contracts/cobertura.md

export type Tratamento =
  | { tratamento: "registrada"; area: string }
  | { tratamento: "no_pai"; pai: string }
  | { tratamento: "nao_registrada"; motivo: string };

const reg = (area: string): Tratamento => ({ tratamento: "registrada", area });
const filho = (pai: string): Tratamento => ({ tratamento: "no_pai", pai });
const nao = (motivo: string): Tratamento => ({ tratamento: "nao_registrada", motivo });

const PRIVADO = "o app promete manter privado o que cada pessoa fez aqui; no máximo entram contagens sem identificar pessoas";

const SENSIVEL_BIBLIA = "dado religioso sensível (decisão pessoal sobre guardar marcações da Bíblia); só a própria pessoa lê, nem liderança nem administração; não entra no histórico de atividades (ADR 0039/0040, FR-029/031)";

const CONTEUDO_BIBLIA = "conteúdo público da Bíblia, escrito só por migração/rotina do mantenedor (nunca pelo app); não é dado de uso nem de pessoa, e não há quem registrar";

const SENSIVEL_BIBLIA_ESTADO = "dado religioso sensível (marcações, posição de leitura e versão padrão da Bíblia); só a própria pessoa lê, nem liderança nem administração; sem gatilho, log ou telemetria, e não entra no histórico de atividades (ADR 0039/0040, FR-029/031)";

export const COBERTURA: Record<string, Tratamento> = {
  biblia_catalogos: nao(CONTEUDO_BIBLIA),
  biblia_versiculos: nao(CONTEUDO_BIBLIA),
  biblia_consentimentos: nao(SENSIVEL_BIBLIA),
  biblia_estado_pessoal: nao(SENSIVEL_BIBLIA_ESTADO),
  biblia_marcacoes: nao(SENSIVEL_BIBLIA_ESTADO),
  // Contas, perfil e privacidade
  perfis: reg("contas"),
  dados_pessoais: reg("perfil"),
  downloads_meus_dados: reg("perfil"),
  administradores_iniciais: nao("e-mails semente da instalação; só mudam por migração ou seed, fora do app"),
  // Ministérios e equipe
  ministerios: reg("ministerios_equipe"),
  participacoes_ministerio: reg("ministerios_equipe"),
  pedidos_entrada_ministerio: reg("ministerios_equipe"),
  funcoes_ministerio: reg("ministerios_equipe"),
  aptidoes: reg("ministerios_equipe"),
  saidas_ministerio: nao("contagem anônima derivada; a saída já consta em participacoes_ministerio"),
  // Escalas
  escalas: reg("escalas"),
  vagas_escala: reg("escalas"),
  respostas_escala: reg("escalas"),
  pedidos_troca: reg("escalas"),
  // Disponibilidade
  consultas_disponibilidade: reg("disponibilidade"),
  datas_consulta: filho("consultas_disponibilidade"),
  restricoes_mes: reg("disponibilidade"),
  excecoes_acumulo: reg("disponibilidade"),
  excecoes_do_lider: reg("disponibilidade"),
  respostas_disponibilidade: nao("uso pessoal da própria pessoa (como as reações); a abertura e o fechamento da consulta ficam registrados"),
  observacoes_disponibilidade: nao("uso pessoal da própria pessoa (como as reações); a abertura e o fechamento da consulta ficam registrados"),
  // Louvor
  grupos_familiares: reg("louvor"),
  integrantes_grupo: reg("louvor"),
  dependencias_pessoas: reg("louvor"),
  geracoes_escala: reg("louvor"),
  limitacoes_geracao: filho("geracoes_escala"),
  versoes_regras: reg("louvor"),
  regras_ministerio: filho("versoes_regras"),
  // Estudos e quiz
  estudos: reg("estudos"),
  blocos_estudo: filho("estudos"),
  imagens_estudo: filho("estudos"),
  imagens_pendentes_estudo: nao("fila técnica de envio de imagem, sem conteúdo próprio"),
  imagens_pendentes_quiz: nao("fila técnica de envio de imagem, sem conteúdo próprio"),
  quizzes: reg("quiz"),
  perguntas_quiz: filho("quizzes"),
  alternativas_quiz: filho("perguntas_quiz"),
  gabaritos_quiz: filho("quizzes"),
  imagens_quiz: filho("quizzes"),
  tentativas_quiz: nao(PRIVADO),
  conclusoes_estudo: nao(PRIVADO),
  // Trilhas
  trilhas: reg("trilhas"),
  passos_trilha: filho("trilhas"),
  // Avisos
  avisos: reg("avisos"),
  imagens_aviso: filho("avisos"),
  // Agenda
  eventos: reg("agenda"),
  ocorrencias_evento: filho("eventos"),
  detalhes_culto: reg("agenda"),
  equipes_fora_do_culto: reg("agenda"),
  folhas_culto: reg("agenda"),
  momentos_culto: filho("folhas_culto"),
  modelos_culto: reg("agenda"),
  itens_modelo_culto: filho("modelos_culto"),
  musicas: reg("louvor"),
  musicas_culto: filho("folhas_culto"),
  reacoes_evento: nao(PRIVADO),
  presencas_evento: nao(PRIVADO),
  // Notificações e preferências
  notificacoes: nao("cada envio de notificação não é registrado; ficam as configurações e as rotinas"),
  entregas_notificacao: nao("cada envio de notificação não é registrado; ficam as configurações e as rotinas"),
  preferencias_notificacao: reg("notificacoes"),
  configuracoes_notificacao: reg("notificacoes"),
  aparelhos_notificacao: reg("notificacoes"),
  // Outras
  instalacao_contadores: nao("contadores anônimos, sem pessoa"),
  paises_telefone: nao("tabela de apoio; só muda por migração"),
  historico_atividades: nao("é o próprio histórico: imutável, sem registrar a si mesmo"),
};

/** Ações que mudam o estado sem passar por uma tabela coberta: o app as registra por função própria. */
export const ACOES_EXPLICITAS: Record<string, string> = {
  entrou: "historico_registrar_entrada (login por senha e por Google; nunca na renovação da sessão)",
  baixou_relatorio: "historico_registrar_download_relatorio (planilha dos relatórios)",
  baixou_historico: "historico_exportar (planilha do histórico, registrada na mesma chamada)",
  gerou: "historico_lote_resumir (geração de escalas do Louvor)",
  limpou: "historico_limpar (rotina de 24 meses)",
};

export type TabelaDoCatalogo = { nome: string; gatilhos: string[] };

/** Compara a lista com o catálogo do banco. Devolve as falhas, em português; vazio = tudo coberto. */
export function verificarCobertura(catalogo: TabelaDoCatalogo[], cobertura: Record<string, Tratamento> = COBERTURA): string[] {
  const falhas: string[] = [];
  const nomes = new Set(catalogo.map((t) => t.nome));
  for (const t of catalogo) {
    const c = cobertura[t.nome];
    const tem = (prefixo: string) => t.gatilhos.some((g) => g.startsWith(prefixo));
    if (!c) {
      falhas.push(`A tabela "${t.nome}" não está em COBERTURA (src/lib/historico/cobertura.ts): ligue o histórico (historico_cobrir) ou marque "não registrada" com o motivo.`);
    } else if (c.tratamento === "registrada" && !(tem("historico_ins") && tem("historico_upd") && tem("historico_del"))) {
      falhas.push(`A tabela "${t.nome}" está como registrada, mas não tem os gatilhos do histórico (historico_cobrir).`);
    } else if (c.tratamento === "no_pai" && !tem("historico_filho")) {
      falhas.push(`A tabela "${t.nome}" está como "no pai", mas não tem o gatilho de filha (historico_cobrir_filho).`);
    } else if (c.tratamento === "nao_registrada") {
      if (!c.motivo.trim()) falhas.push(`A tabela "${t.nome}" está como "não registrada" sem motivo.`);
      if (tem("historico_ins") || tem("historico_upd") || tem("historico_del") || tem("historico_filho"))
        falhas.push(`A tabela "${t.nome}" está como "não registrada", mas tem gatilho do histórico.`);
    }
  }
  for (const nome of Object.keys(cobertura)) {
    if (!nomes.has(nome)) falhas.push(`COBERTURA cita "${nome}", que não existe mais no banco.`);
  }
  return falhas;
}

// As consultas ao banco que cada tela medida faz, escritas como SQL para o `EXPLAIN (ANALYZE)` do
// `explicar-consultas.ts` (feature 009; contrato de medições, item 3).
//
// Cada entrada espelha UMA chamada do servidor ao Supabase (PostgREST ou `rpc`), lida do código das
// páginas e de `src/lib/**/consultas.ts`. O SQL das consultas de tabela é o que o PostgREST gera, em
// essência; as funções (`rpc`) são chamadas por `select * from public.<função>(...)`. Se uma tela mudar de
// consulta, esta lista tem de mudar junto: a contagem de chamadas por tela (registrador do servidor) é a
// conferência de que a lista cobre tudo o que a tela faz.
//
// `{eu}` vira o identificador da pessoa simulada e `{louvor}` o do ministério Louvor do seed.
import type { Ator } from "./telas";

export type ConsultaDeTela = {
  tela: string;
  nome: string;
  /** `anonimo` roda como o papel `anon` (a página pública não tem login). */
  ator: Exclude<Ator, "visitante"> | "anonimo";
  sql: string;
};

const PERFIL_DA_SESSAO = "select id, nome, email, situacao, papel from public.perfis where id = '{eu}'";
const MES_ATUAL = "date_trunc('month', current_date)::date";
const COLUNAS_INFORMATIVO =
  "id, ministerio_id, ministerio_nome, titulo, trecho, situacao, situacao_efetiva, fixado, validade, publicado_em, editado_em, novo, imagem_alt, imagem_versao";

export const CONSULTAS: readonly ConsultaDeTela[] = [
  // início (membro e administrador)
  { tela: "inicio", nome: "perfil-da-sessao", ator: "membro", sql: PERFIL_DA_SESSAO },
  { tela: "inicio", nome: "pendencias-de-escala", ator: "membro", sql: "select * from public.contar_pendencias_escala()" },
  { tela: "inicio", nome: "consultas-pendentes", ator: "membro", sql: "select * from public.contar_consultas_pendentes()" },
  { tela: "inicio-admin", nome: "perfil-da-sessao", ator: "admin", sql: PERFIL_DA_SESSAO },
  { tela: "inicio-admin", nome: "pedidos-pendentes", ator: "admin", sql: "select * from public.contar_pedidos_pendentes()" },
  {
    tela: "inicio-admin",
    nome: "contas-novas",
    ator: "admin",
    sql: "select count(id) from public.perfis where situacao = 'pendente' and email_verificado = true",
  },
  { tela: "inicio-admin", nome: "pendencias-de-escala", ator: "admin", sql: "select * from public.contar_pendencias_escala()" },
  { tela: "inicio-admin", nome: "consultas-pendentes", ator: "admin", sql: "select * from public.contar_consultas_pendentes()" },

  // escalas
  { tela: "escalas", nome: "perfil-da-sessao", ator: "membro", sql: PERFIL_DA_SESSAO },
  { tela: "escalas", nome: "minhas-escalas", ator: "membro", sql: "select * from public.minhas_escalas(false)" },
  { tela: "escalas-lider", nome: "perfil-da-sessao", ator: "lider", sql: PERFIL_DA_SESSAO },
  {
    tela: "escalas-lider",
    nome: "ministerio",
    ator: "lider",
    sql: "select id, nome, descricao, ativo from public.ministerios where id = '{louvor}'",
  },
  { tela: "escalas-lider", nome: "escalas-do-ministerio", ator: "lider", sql: "select * from public.listar_escalas_ministerio('{louvor}', false)" },
  { tela: "escalas-lider", nome: "ministerios-que-lidero", ator: "lider", sql: "select * from public.ministerios_que_lidero()" },
  {
    tela: "escalas-lider",
    nome: "minhas-participacoes",
    ator: "lider",
    sql: "select p.ministerio_id, p.papel, m.nome, m.descricao, m.ativo from public.participacoes_ministerio p left join public.ministerios m on m.id = p.ministerio_id where p.perfil_id = '{eu}'",
  },

  // disponibilidade
  { tela: "disponibilidade", nome: "perfil-da-sessao", ator: "membro", sql: PERFIL_DA_SESSAO },
  { tela: "disponibilidade", nome: "minhas-consultas", ator: "membro", sql: "select * from public.minhas_consultas()" },

  // Louvor
  { tela: "louvor", nome: "perfil-da-sessao", ator: "lider", sql: PERFIL_DA_SESSAO },
  {
    tela: "louvor",
    nome: "ministerio",
    ator: "lider",
    sql: "select id, nome, descricao, ativo from public.ministerios where id = '{louvor}'",
  },
  { tela: "louvor", nome: "ministerio-tem-geracao", ator: "lider", sql: "select * from public.ministerio_tem_geracao('{louvor}')" },
  { tela: "louvor", nome: "dados-de-apoio", ator: "lider", sql: "select * from public.listar_dados_apoio('{louvor}')" },
  { tela: "louvor", nome: "dados-do-mes", ator: "lider", sql: `select * from public.ler_dados_louvor('{louvor}', ${MES_ATUAL})` },
  { tela: "louvor", nome: "conjunto-de-regras", ator: "lider", sql: "select * from public.ler_conjunto_regras('{louvor}')" },

  // informativos
  { tela: "informativos", nome: "perfil-da-sessao", ator: "membro", sql: PERFIL_DA_SESSAO },
  {
    tela: "informativos",
    nome: "lista",
    ator: "membro",
    sql: `select ${COLUNAS_INFORMATIVO} from public.informativos_leitura where situacao_efetiva = 'publicado' order by fixado desc, publicado_em desc, id asc limit 21`,
  },
  { tela: "informativos", nome: "papel-da-pessoa", ator: "membro", sql: "select papel from public.perfis where id = '{eu}'" },
  {
    tela: "informativos",
    nome: "ministerios-do-filtro",
    ator: "membro",
    sql: "select m.id, m.nome, m.ativo from public.participacoes_ministerio p join public.ministerios m on m.id = p.ministerio_id where p.perfil_id = '{eu}'",
  },

  // página pública
  { tela: "publica", nome: "lista-publica", ator: "anonimo", sql: "select * from public.listar_informativos_publicos(21)" },
];

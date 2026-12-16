// Leituras do histórico de atividades feitas no servidor (029). Aqui NÃO há regra de acesso: cada função `historico_*` do banco confere quem chama (administrador ou
// líder) e restringe ao alcance da pessoa. Quem está fora do alcance recebe o mesmo erro de um item que não existe.
import { criarClienteServidor } from "@/lib/supabase/server";
import { falhouRegistro } from "./erros";
import { TAMANHO_DA_PAGINA, type Cursor, type FiltroDoHistorico, type InicioDoHistorico, type LinhaDoHistorico, type OpcoesDoHistorico, type PaginaDoHistorico } from "./tipos";

type Cliente = Awaited<ReturnType<typeof criarClienteServidor>>;

export class ErroSemAcessoHistorico extends Error {
  constructor() {
    super("Sem acesso ao histórico.");
    this.name = "ErroSemAcessoHistorico";
  }
}
export class ErroConsultaHistorico extends Error {
  constructor(public registro = false) {
    super("Não foi possível carregar o histórico agora.");
    this.name = "ErroConsultaHistorico";
  }
}
export class ErroLimiteDaPlanilha extends Error {
  constructor() {
    super("Muitos registros para uma planilha.");
    this.name = "ErroLimiteDaPlanilha";
  }
}

function traduzir(mensagem: string): Error {
  if (/sem_permissao|nao_encontrado/.test(mensagem)) return new ErroSemAcessoHistorico();
  if (/limite_excedido/.test(mensagem)) return new ErroLimiteDaPlanilha();
  return new ErroConsultaHistorico(falhouRegistro(mensagem));
}

async function chamar<T>(supabase: Cliente, funcao: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(funcao, args);
  if (error) throw traduzir(error.message);
  return data as T;
}

export async function listarHistorico(filtro: FiltroDoHistorico, cursor: Cursor | null): Promise<PaginaDoHistorico> {
  const supabase = await criarClienteServidor();
  const linhas =
    (await chamar<LinhaDoHistorico[] | null>(supabase, "historico_listar", {
      p_filtros: filtro,
      p_depois_criado: cursor?.criado ?? null,
      p_depois_id: cursor?.id ?? null,
      p_limite: TAMANHO_DA_PAGINA,
    })) ?? [];
  const tem_mais = linhas.length > TAMANHO_DA_PAGINA;
  const pagina = tem_mais ? linhas.slice(0, TAMANHO_DA_PAGINA) : linhas;
  const ultimo = pagina[pagina.length - 1];
  return { linhas: pagina, proximo: tem_mais && ultimo ? { criado: ultimo.criado_em, id: ultimo.id } : null };
}

export async function detalheDoHistorico(id: number): Promise<LinhaDoHistorico> {
  const supabase = await criarClienteServidor();
  const linhas = (await chamar<LinhaDoHistorico[] | null>(supabase, "historico_detalhe", { p_id: id })) ?? [];
  if (!linhas[0]) throw new ErroSemAcessoHistorico();
  return linhas[0];
}

export async function inicioDoHistorico(): Promise<InicioDoHistorico> {
  const supabase = await criarClienteServidor();
  const linhas = (await chamar<InicioDoHistorico[] | null>(supabase, "historico_inicio", {})) ?? [];
  return linhas[0] ?? { desde: null, meses_guarda: 24 };
}

export async function opcoesDoHistorico(): Promise<OpcoesDoHistorico> {
  const supabase = await criarClienteServidor();
  return chamar<OpcoesDoHistorico>(supabase, "historico_opcoes", {});
}

export async function exportarHistorico(filtro: FiltroDoHistorico): Promise<LinhaDoHistorico[]> {
  const supabase = await criarClienteServidor();
  return (await chamar<LinhaDoHistorico[] | null>(supabase, "historico_exportar", { p_filtros: filtro })) ?? [];
}

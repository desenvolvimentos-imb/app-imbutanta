// Apoio dos testes dos relatórios (020): cria, pelo cliente administrativo do Supabase LOCAL, uma escala publicada ontem (PX e ENT, com resposta) e outra daqui a 3 dias com
// uma vaga vazia e uma pessoa sem resposta (gera pendência), no ministério X da matriz dos estudos. Só dados fictícios.
import type { Page } from "@playwright/test";
import { clienteAdmin } from "./admin";
import { diaEm } from "./avisos";
import type { MatrizEstudos } from "./estudos";

export async function criarEscalasDeRelatorio(m: MatrizEstudos) {
  const admin = clienteAdmin();
  const X = m.ministerios.X.id;
  const { data: funcao, error: e1 } = await admin.from("funcoes_ministerio").insert({ ministerio_id: X, nome: "Função de teste" }).select("id").single();
  if (e1 || !funcao) throw e1 ?? new Error("função não criada");

  const nova = async (evento: string, data: string, vagas: (string | null)[]) => {
    const { data: escala, error } = await admin.from("escalas").insert({ ministerio_id: X, evento, data, horario: "19:00", situacao: "publicada" }).select("id").single();
    if (error || !escala) throw error ?? new Error("escala não criada");
    const { error: ev } = await admin.from("vagas_escala").insert(vagas.map((perfil, i) => ({ escala_id: escala.id, funcao_id: funcao.id, perfil_id: perfil, ordem: i + 1 })));
    if (ev) throw ev;
    return escala.id as string;
  };

  const passada = await nova("Culto de ontem (teste)", diaEm(-1), [m.atores.PX.id, m.atores.ENT.id]);
  await admin.from("respostas_escala").insert([
    { escala_id: passada, perfil_id: m.atores.PX.id, resposta: "confirmado" },
    { escala_id: passada, perfil_id: m.atores.ENT.id, resposta: "recusado" },
  ]);
  const futura = await nova("Culto em 3 dias (teste)", diaEm(3), [m.atores.PX.id, null]);
  return { passada, futura };
}

/** Os nomes de todas as pessoas da matriz, para conferir que não aparecem na planilha nem na impressão. */
export const nomesDasPessoas = (m: MatrizEstudos) => Object.values(m.atores).map((p) => p.nome);

export type LinhaDaFaixa = { quantidade: number; esquerda: number; direita: number };
export type MedidaDaFaixa = { faixas: number; cartoes: number; cartoesNaFaixa: number; esquerda: number; direita: number; linhas: LinhaDaFaixa[] };

/** Mede a faixa de cartões-resumo no computador: quantas faixas existem, quantos cartões, e, por linha (mesmo topo), quantos cartões e onde começa e termina. */
export async function medirFaixa(page: Page): Promise<MedidaDaFaixa> {
  return page.evaluate(() => {
    const faixas = [...document.querySelectorAll<HTMLElement>('[data-testid="faixa-de-cartoes"]')];
    const todos = document.querySelectorAll('[data-testid="cartao-numero"]').length;
    const faixa = faixas[0];
    if (!faixa) return { faixas: 0, cartoes: todos, cartoesNaFaixa: 0, esquerda: 0, direita: 0, linhas: [] };
    const caixa = faixa.getBoundingClientRect();
    const porTopo = new Map<number, DOMRect[]>();
    for (const c of faixa.querySelectorAll('[data-testid="cartao-numero"]')) {
      const r = c.getBoundingClientRect();
      const topo = Math.round(r.top);
      porTopo.set(topo, [...(porTopo.get(topo) ?? []), r]);
    }
    const linhas = [...porTopo.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([, rs]) => ({ quantidade: rs.length, esquerda: Math.min(...rs.map((r) => r.left)), direita: Math.max(...rs.map((r) => r.right)) }));
    return { faixas: faixas.length, cartoes: todos, cartoesNaFaixa: linhas.reduce((n, l) => n + l.quantidade, 0), esquerda: caixa.left, direita: caixa.right, linhas };
  });
}

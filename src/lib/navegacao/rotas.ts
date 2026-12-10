// Funções puras sobre o mapa de rotas: área ativa, abas, tela de nível acima e trilha. Sem acesso a banco nem a `window`,
// para serem testadas por unidade e usadas no servidor e no cliente.
import { ABAS, DESTINOS, ROTAS, type Aba, type AreaComAbas, type AreaId, type RotaDoMapa } from "./definicao";

export type Casamento = { rota: RotaDoMapa; parametros: Record<string, string> };
export type PassoDaTrilha = { rotulo: string; href: string };

const POR_PADRAO = new Map(ROTAS.map((r) => [r.padrao, r]));

/** Tira consulta, âncora e barra final: `/estudos/?x=1` vira `/estudos`. */
export function normalizar(caminho: string): string {
  const semConsulta = caminho.split(/[?#]/)[0] ?? "";
  const limpo = semConsulta.length > 1 ? semConsulta.replace(/\/+$/, "") : semConsulta;
  return limpo || "/";
}

function casar(padrao: string, caminho: string): Record<string, string> | null {
  const p = padrao.split("/");
  const c = caminho.split("/");
  if (p.length !== c.length) return null;
  const parametros: Record<string, string> = {};
  for (let i = 0; i < p.length; i++) {
    const trecho = /^\[(.+)\]$/.exec(p[i]);
    if (trecho) parametros[trecho[1]] = c[i];
    else if (p[i] !== c[i]) return null;
  }
  return parametros;
}

/**
 * Acha a linha do mapa para um endereço. Padrões fixos vencem os que têm `[parametro]` (`/ministerios/novo` não é
 * `/ministerios/[id]`). Endereço desconhecido cai na linha do endereço mais próximo acima, sem lançar erro.
 */
export function casarRota(caminho: string): Casamento | null {
  let atual = normalizar(caminho);
  while (atual !== "/") {
    let melhor: Casamento | null = null;
    let melhorVariaveis = Infinity;
    for (const rota of ROTAS) {
      const parametros = casar(rota.padrao, atual);
      if (!parametros) continue;
      const variaveis = Object.keys(parametros).length;
      if (variaveis < melhorVariaveis) {
        melhor = { rota, parametros };
        melhorVariaveis = variaveis;
      }
    }
    if (melhor) return melhor;
    atual = atual.slice(0, atual.lastIndexOf("/")) || "/";
  }
  return null;
}

/** Área cujo destino fica marcado (ou `null` quando a tela não pertence a nenhum destino). */
export function areaDe(caminho: string): AreaId | null {
  return casarRota(caminho)?.rota.area ?? null;
}

function preencher(padrao: string, parametros: Record<string, string>): string {
  return padrao.replace(/\[(.+?)\]/g, (_, nome: string) => parametros[nome] ?? "");
}

/** Endereço da tela de nível acima (botão Voltar); `null` no início. */
export function paiDe(caminho: string): string | null {
  const achou = casarRota(caminho);
  if (!achou?.rota.pai) return null;
  return preencher(achou.rota.pai, achou.parametros);
}

/** Nome da seção para o cabeçalho: o do destino da área; sem área, o da própria tela. */
export function nomeDaSecao(caminho: string): string {
  const achou = casarRota(caminho);
  if (!achou) return "IM Butantã";
  const destino = DESTINOS.find((d) => d.id === achou.rota.area);
  return destino ? destino.rotulo : achou.rota.rotulo;
}

/** Do início até a tela atual. Segmentos que variam usam o rótulo genérico do mapa (o nome real só existe na página). */
export function trilhaDe(caminho: string): PassoDaTrilha[] {
  const achou = casarRota(caminho);
  if (!achou) return [{ rotulo: "Início", href: "/inicio" }];
  const passos: PassoDaTrilha[] = [];
  let atual: RotaDoMapa | undefined = achou.rota;
  let guarda = 0;
  while (atual && guarda++ < 12) {
    passos.unshift({ rotulo: atual.rotulo, href: preencher(atual.padrao, achou.parametros) });
    atual = atual.pai ? POR_PADRAO.get(atual.pai) : undefined;
  }
  return passos;
}

/** Nome que o leitor de tela lê numa aba: SEMPRE o rótulo completo, mesmo quando a tela mostra o curto. */
export const nomeAcessivelDaAba = (aba: Aba): string => aba.rotulo;

/** Texto que aparece na tela: o rótulo curto quando existe (cabe no celular), senão o completo. */
export const rotuloVisivelDaAba = (aba: Aba): string => aba.rotuloCurto ?? aba.rotulo;

/** Abas da tela, só quando a própria tela é uma aba (nas telas internas, voltar e trilha fazem esse papel). */
export function abasDe(caminho: string): { area: AreaComAbas; abas: readonly Aba[] } | null {
  const normal = normalizar(caminho);
  for (const [area, abas] of Object.entries(ABAS) as [AreaComAbas, readonly Aba[]][]) {
    if (abas.some((a) => a.href === normal)) return { area, abas };
  }
  return null;
}

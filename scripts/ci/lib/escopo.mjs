// Decisão do que a CI roda (feature 018). Funções PURAS (sem Git, sem rede, sem disco): quem lê o diff e escreve as
// saídas é `decidir-escopo.mjs`. Regra de ouro: na dúvida, SUÍTE COMPLETA, nunca menos testes.

/** Rótulo do PR que força a suíte completa. */
export const ROTULO_COMPLETA = "suite-completa";
/** Quantos segundos de e2e justificam mais um fragmento (cada fragmento custa ~2,5 min de preparo). */
export const ALVO_SEGUNDOS_POR_FRAGMENTO = 150;
export const MAX_FRAGMENTOS = 4;

const escapar = (texto) => texto.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
const cache = new Map();

/**
 * Casamento de caminhos do mapa de áreas:
 * - com `*` ou `**`: o caminho inteiro (`*` = qualquer texto sem `/`; `**` = qualquer texto);
 * - sem curinga (inclusive terminado em `/`): PREFIXO do caminho.
 */
export function casa(padrao, caminho) {
  let regex = cache.get(padrao);
  if (!regex) {
    if (padrao.includes("*")) {
      const miolo = padrao
        .split("**")
        .map((parte) => parte.split("*").map(escapar).join("[^/]*"))
        .join(".*");
      regex = new RegExp(`^${miolo}$`);
    } else {
      regex = new RegExp(`^${escapar(padrao)}`);
    }
    cache.set(padrao, regex);
  }
  return regex.test(caminho);
}

const algumCasa = (padroes, caminho) => (padroes ?? []).find((padrao) => casa(padrao, caminho));

/**
 * Classifica UM arquivo alterado. Ordem: global > sem efeito > área > desconhecido.
 * (Global primeiro para que nada que afete tudo seja "rebaixado" por um padrão de área mais largo.)
 */
export function classificar(caminho, mapa) {
  const global = algumCasa(mapa.globais, caminho);
  if (global) return { tipo: "global", padrao: global };
  if (algumCasa(mapa.semEfeito, caminho)) return { tipo: "semEfeito" };
  const areas = mapa.areas
    .filter((area) => algumCasa(area.codigo, caminho) || algumCasa(area.e2e, caminho))
    .map((area) => area.nome);
  if (areas.length > 0) return { tipo: "areas", areas };
  return { tipo: "desconhecido" };
}

/** Todos os arquivos e2e (`*.spec.ts`) de uma área, entre os `todosE2e` existentes. */
export function e2eDaArea(area, todosE2e) {
  return todosE2e.filter((arquivo) => algumCasa(area.e2e, arquivo));
}

const ehSpec = (arquivo) => /\.spec\.ts$/.test(arquivo);

/**
 * Decide o escopo dos testes ponta a ponta.
 * @param {object} p
 * @param {"pull_request"|"push"} p.evento
 * @param {string} p.destino   branch de destino do PR (ou a branch do push)
 * @param {string[]} [p.rotulos] rótulos do PR
 * @param {string[]|null} p.arquivos arquivos alterados (renomeado = os dois caminhos); null = não foi possível listar
 * @param {any} p.mapa
 * @param {string[]} p.todosE2e todos os arquivos `*.spec.ts` que existem
 * @param {boolean} [p.forcarCompleta]
 */
export function decidirEscopo({ evento, destino, rotulos = [], arquivos, mapa, todosE2e, forcarCompleta = false }) {
  const completa = (motivo, extra = {}) => ({
    completa: true,
    motivo,
    areas: [],
    tocadas: {},
    e2e: [...todosE2e].filter(ehSpec).sort(),
    ...extra,
  });

  if (forcarCompleta) return completa("pedido explícito (opção de linha de comando)");
  if (evento === "push") return completa(`push em \`${destino}\`: a suíte completa é a rede de segurança depois do merge`);
  if (destino === "main") return completa("PR para `main`: sempre a suíte completa");
  if (rotulos.includes(ROTULO_COMPLETA)) return completa(`a pedido: rótulo \`${ROTULO_COMPLETA}\``);
  if (!Array.isArray(arquivos) || arquivos.length === 0) {
    return completa("não foi possível listar os arquivos alterados (na dúvida, tudo)");
  }

  const tocadas = {}; // área -> arquivos alterados nela
  let semEfeito = 0;
  for (const arquivo of arquivos) {
    const c = classificar(arquivo, mapa);
    if (c.tipo === "global") return completa(`mudança que afeta tudo: \`${arquivo}\` (regra \`${c.padrao}\`)`);
    if (c.tipo === "desconhecido") return completa(`arquivo fora do mapa de áreas: \`${arquivo}\` (na dúvida, tudo)`);
    if (c.tipo === "semEfeito") semEfeito++;
    else for (const area of c.areas) (tocadas[area] ??= []).push(arquivo);
  }

  const nomes = Object.keys(tocadas).sort();
  const escolhidos = new Set(mapa.fumaca);
  for (const nome of nomes) {
    const area = mapa.areas.find((a) => a.nome === nome);
    for (const arquivo of e2eDaArea(area, todosE2e)) escolhidos.add(arquivo);
  }
  const motivo =
    nomes.length === 0
      ? "só arquivos sem efeito no app (documentação, testes que rodam sempre): fumaça"
      : `áreas tocadas: ${nomes.join(", ")}`;
  return {
    completa: false,
    motivo,
    areas: nomes,
    tocadas,
    semEfeito,
    e2e: [...escolhidos].filter((arquivo) => todosE2e.includes(arquivo)).sort(),
  };
}

/**
 * Divide arquivos em fragmentos equilibrados POR DURAÇÃO (maior primeiro, no fragmento mais vazio).
 * Arquivo sem duração conhecida pesa `padrao_segundos`: nunca fica de fora.
 */
export function particionar(arquivos, duracoes, { max = MAX_FRAGMENTOS, alvo = ALVO_SEGUNDOS_POR_FRAGMENTO } = {}) {
  const padrao = duracoes?.padrao_segundos ?? 30;
  const peso = (arquivo) => duracoes?.arquivos?.[arquivo] ?? padrao;
  const unicos = [...new Set(arquivos)];
  if (unicos.length === 0) return [];
  const total = unicos.reduce((soma, arquivo) => soma + peso(arquivo), 0);
  const quantidade = Math.min(max, Math.max(1, Math.ceil(total / alvo)));
  const caixas = Array.from({ length: quantidade }, () => ({ arquivos: [], estimativa: 0 }));
  const ordenados = [...unicos].sort((a, b) => peso(b) - peso(a) || a.localeCompare(b));
  for (const arquivo of ordenados) {
    const menor = caixas.reduce((m, c) => (c.estimativa < m.estimativa ? c : m), caixas[0]);
    menor.arquivos.push(arquivo);
    menor.estimativa += peso(arquivo);
  }
  const usadas = caixas.filter((c) => c.arquivos.length > 0);
  return usadas.map((c, i) => ({
    fragmento: i + 1,
    total: usadas.length,
    arquivos: c.arquivos.sort(),
    estimativa: Math.round(c.estimativa),
  }));
}

/** Pode pular o trabalho de um `push` em `main` porque um PR para `main` com a MESMA árvore já passou? */
export function podeReaproveitar({ arvoreAtual, prs }) {
  if (!arvoreAtual) return false;
  return prs.some((pr) => pr.base === "main" && pr.verde === true && pr.arvoreHead === arvoreAtual);
}

/** Resumo em Markdown para o PR (modelo em contracts/decisao-de-escopo.md). */
export function resumoMarkdown({ decisao, mapa, fragmentos, reaproveitar = false }) {
  const linhas = ["## Escopo dos testes ponta a ponta", ""];
  if (reaproveitar) {
    linhas.push("Resultado: **reaproveitado** — o PR para `main` com o mesmo conteúdo já passou na suíte completa.", "");
    return linhas.join("\n");
  }
  linhas.push(
    `Resultado: **${decisao.completa ? "suíte completa" : "parcial"}** — ${decisao.motivo}`,
    "",
    "| Grupo | Rodou? | Por quê |",
    "|---|---|---|",
    "| Verificações rápidas (lint, tipos, unitários) | sim | sempre |",
    "| Banco (pgTAP) e integração | sim | sempre |",
  );
  if (decisao.completa) {
    linhas.push(`| e2e completo (${decisao.e2e.length} arquivos) | sim | ${decisao.motivo} |`);
  } else {
    linhas.push(`| Fumaça (${mapa.fumaca.length} arquivos) | sim | todo PR |`);
    const quantidadeE2e = (area) => decisao.e2e.filter((arquivo) => algumCasa(area.e2e, arquivo)).length;
    const naoTocadas = [];
    for (const area of mapa.areas) {
      const tocada = decisao.tocadas[area.nome];
      const obrigatoria = area.obrigatoria ? " (teste obrigatório da constituição)" : "";
      if (tocada) {
        const mostra = tocada.slice(0, 3).join(", ") + (tocada.length > 3 ? `, … (+${tocada.length - 3})` : "");
        linhas.push(`| Área ${area.nome}${obrigatoria} (${quantidadeE2e(area)} arquivos) | sim | arquivos alterados: ${mostra} |`);
      } else if (area.e2e.length > 0) {
        naoTocadas.push(area.nome);
      }
    }
    if (naoTocadas.length > 0) linhas.push(`| Áreas ${naoTocadas.join(", ")} | não | nenhum arquivo alterado nelas |`);
  }
  const fatias = fragmentos.map((f) => `${f.estimativa} s`).join(" e ");
  linhas.push(
    "",
    `Fragmentos: ${fragmentos.length} (estimativa ${fatias}).` +
      (decisao.completa ? "" : ` Para rodar tudo, ponha o rótulo \`${ROTULO_COMPLETA}\` no PR.`),
    "",
  );
  return linhas.join("\n");
}

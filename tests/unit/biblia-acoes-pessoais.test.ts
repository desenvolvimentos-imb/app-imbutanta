import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { criarBancoMemoria } from "./biblia-banco-memoria";
import { escolherVersaoPadrao, lerMarcadas, marcarVersiculo, type Ambiente } from "@/lib/biblia/acoes-pessoais";
import { NAO_ACEITOU } from "@/lib/biblia/configuracao";
import { lerPessoal } from "@/lib/biblia/armazenamento";
import type { Rpc } from "@/lib/biblia/sincronizacao";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined }) }));
vi.mock("@/app/actions/biblia-sincronizacao", () => ({ lerEstadoDaBiblia: async () => ({ data: null, error: null }), aplicarOperacoesDaBiblia: async () => ({ data: null, error: null }) }));

import { VersiculosDoCapitulo } from "@/components/biblia/VersiculosDoCapitulo";
import { UsarComoPadrao } from "@/components/biblia/UsarComoPadrao";

// PR 4 da Bíblia (030, T042/T049): marcar versículo e usar versão como padrão, só com aceite. Dados fictícios.
const G = "11111111-1111-4111-8111-111111111111";
const alvo = { versao: "ficticia-a", livro: "livro-x", capitulo: 1 };

function servidor(opcoes: { rede?: boolean } = {}) {
  const aplicadas: Record<string, unknown>[] = [];
  const rpc: Rpc = {
    async lerEstado() {
      if (opcoes.rede) return { data: null, error: { message: "rede" } };
      return { data: { reiniciar: false, geracao: G, revisao_ate: 1, marcacoes: [], estado: null, proximo_cursor: null }, error: null };
    },
    async aplicarOperacoes(_g, ops) {
      if (opcoes.rede) return { data: null, error: { message: "rede" } };
      aplicadas.push(...(ops as Record<string, unknown>[]));
      return { data: { resultados: (ops as { id: string }[]).map((o) => ({ id: o.id, resultado: "aplicada" })) }, error: null };
    },
  };
  return { rpc, aplicadas };
}

let n = 0;
const ambiente = (rpc: Rpc, extra: { aceite?: Ambiente["aceite"] } = {}) => ({
  banco: criarBancoMemoria(),
  rpc,
  pessoa: "p1",
  agora: () => 1_000_000 + n,
  novoId: () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`,
  ...extra,
}) satisfies Ambiente;

describe("marcar versículo", () => {
  it("DEFINE a marcação (não alterna), envia ao servidor e a lê de volta; desmarcar deixa de listar", async () => {
    const s = servidor();
    const a = ambiente(s.rpc);
    expect(await marcarVersiculo(a, { ...alvo, versiculo: 3 }, true)).toEqual({ ok: true, pendentes: 0 });
    expect(s.aplicadas).toHaveLength(1);
    expect(s.aplicadas[0]).toMatchObject({ tipo: "definir_marcacao", versiculo: 3, marcada: true });
    expect(await lerMarcadas(a, alvo)).toEqual([3]);
    await marcarVersiculo(a, { ...alvo, versiculo: 1 }, true);
    await marcarVersiculo(a, { ...alvo, versiculo: 3 }, false);
    expect(await lerMarcadas(a, alvo)).toEqual([1]);
    expect(await lerMarcadas(a, { ...alvo, capitulo: 2 })).toEqual([]); // outro capítulo: nada
  });

  it("sem conexão a marcação NÃO se perde: fica na fila do aparelho e o resultado diz quantas estão pendentes", async () => {
    const a = ambiente(servidor({ rede: true }).rpc);
    // sem conexão nem a geração é conhecida: nada a gravar com segurança
    expect(await marcarVersiculo(a, { ...alvo, versiculo: 2 }, true)).toEqual({ ok: false, motivo: "armazenamento" });
    // já com o aparelho conhecido (visita anterior), a falha de rede só deixa a ação pendente
    const s = servidor();
    const b = ambiente(s.rpc);
    await marcarVersiculo(b, { ...alvo, versiculo: 1 }, true);
    const offline = servidor({ rede: true });
    const volta = { ...b, rpc: offline.rpc };
    const r = await marcarVersiculo(volta, { ...alvo, versiculo: 2 }, true);
    expect(r).toEqual({ ok: true, pendentes: 1 });
    expect(await lerMarcadas(volta, alvo)).toEqual([1, 2]);
    const l = await lerPessoal(b.banco, "p1", G);
    expect(l.ok && l.dados.fila).toHaveLength(1);
  });

  it("sem aceite nada é gravado nem consultado", async () => {
    const s = servidor();
    const a = ambiente(s.rpc, { aceite: NAO_ACEITOU });
    expect(await marcarVersiculo(a, { ...alvo, versiculo: 1 }, true)).toEqual({ ok: false, motivo: "aceite" });
    expect(await escolherVersaoPadrao(a, "ficticia-a")).toEqual({ ok: false, motivo: "aceite" });
    expect(await lerMarcadas(a, alvo)).toEqual([]);
    expect(s.aplicadas).toHaveLength(0);
    expect([...a.banco.lojas.values()].every((l) => l.size === 0)).toBe(true);
  });
});

describe("versão padrão", () => {
  it("grava a preferência da conta e envia", async () => {
    const s = servidor();
    expect(await escolherVersaoPadrao(ambiente(s.rpc), "ficticia-b")).toEqual({ ok: true, pendentes: 0 });
    expect(s.aplicadas[0]).toMatchObject({ tipo: "definir_preferencia", versao: "ficticia-b" });
  });
});

describe("componentes", () => {
  const unidades = [
    { numero: 1, texto: "Primeiro." },
    { numero: 2, segmento: "a", texto: "Segundo a." },
    { numero: 2, segmento: "b", texto: "Segundo b." },
  ];
  const html = (marcacao?: { pessoaId: string }) => renderToStaticMarkup(createElement(VersiculosDoCapitulo, { unidades, versao: "ficticia-a", livro: "joao", capitulo: 3, marcacao }));

  it("sem aceite (sem `marcacao`) é só leitura: nenhum botão", () => {
    expect(html()).not.toContain("<button");
    expect(html()).toContain("Segundo a.");
  });

  it("com aceite há um botão por versículo (não por segmento), com aria-pressed e rótulo claro", () => {
    const h = html({ pessoaId: "p1" });
    expect(h.match(/<button/g)).toHaveLength(2);
    expect(h).toContain('aria-pressed="false"');
    expect(h).toContain('aria-label="Marcar o versículo 2"');
  });

  it("'Usar como padrão' só aparece quando a versão aberta ainda não é a padrão", () => {
    const base = { pessoaId: "p1", versao: "ficticia-b", nomeDaVersao: "Versão B" };
    expect(renderToStaticMarkup(createElement(UsarComoPadrao, { ...base, versaoPadrao: "ficticia-a" }))).toContain("Usar como padrão");
    const ja = renderToStaticMarkup(createElement(UsarComoPadrao, { ...base, versaoPadrao: "ficticia-b" }));
    expect(ja).not.toContain("<button");
    expect(ja).toContain("Versão B é a sua versão padrão.");
  });
});

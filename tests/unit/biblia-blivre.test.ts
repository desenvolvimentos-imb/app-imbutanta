// BLIVRE TR (feature 030, ADR 0043): importador VPL, digests fixados, crédito CC BY 3.0 BR e consistência entre TS e migração. SÓ dados fictícios:
// o texto real nunca é lido aqui (vive em dados-locais/, fora do Git).
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CreditoBiblia } from "@/components/biblia/CreditoBiblia";
import { LeitorBiblia } from "@/components/biblia/LeitorBiblia";
import { BLIVRE_ATRIBUICAO, BLIVRE_CATALOGO, BLIVRE_LINKS, BLIVRE_VERSAO } from "@/lib/biblia/blivre";
import { LIVROS } from "@/lib/biblia/catalogo";
import { ESTRUTURA_BLIVRE } from "@/lib/biblia/estrutura-blivre";
import { catalogoPublicado, IDENTIDADES_PUBLICADAS, versoesPublicadas } from "@/lib/biblia/publicado";
import { BLIVRE, CODIGOS_VPL, analisarVpl, gerarSqlDeImportacao, importarBlivreVpl, sha256De, type Gravador, type LinhaDeVersiculo } from "../../scripts/biblia/importar-corpus";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, replace: () => {} }) }));

// Três "livros" de mentira, no formato VPL (BOM + CRLF), com texto fictício.
const CODIGOS = ["GEN", "EXO", "LEV"] as const;
const vpl = (linhas: string[]) => "\uFEFF" + linhas.join("\r\n") + "\r\n";
const ficticio = vpl(["GEN 1:1 Texto fictício um.", "GEN 1:2 Texto fictício dois.", "GEN 2:1 Texto fictício tres.", "EXO 1:1 Texto fictício quatro.", "LEV 1:1 Texto fictício cinco."]);
const base = { versao: "teste-vpl", revisao: "r1", codigos: CODIGOS, versiculosEsperados: 5 };

describe("registro da BLIVRE (ADR 0043)", () => {
  it("fixa release, asset e digests medidos; 66 códigos na ordem do catálogo", () => {
    expect(BLIVRE.urlZip).toBe("https://github.com/blivre/BibliaLivre/releases/download/2018.2.0/bliv-tr_vpl.zip");
    expect(BLIVRE.sha256Zip).toBe("af8d9876919c4ca67195b8d8adcb9998a63f25ea4509750574ab6a7eedb9e2f1");
    expect(BLIVRE.sha256Texto).toBe("43e41dc7a979c2f668fce941d10c2ecd564912a3a02554706f78d66602248d52");
    expect(BLIVRE.versiculosEsperados).toBe(31102);
    expect(CODIGOS_VPL).toHaveLength(66);
    expect(LIVROS).toHaveLength(66);
  });
  it("o ADR 0043 registra os mesmos digests", () => {
    const adr = readFileSync("docs/decisions/0043-biblia-blivre-entrega-nvi-ntlh-extensoes.md", "utf8");
    expect(adr).toContain(BLIVRE.sha256Zip);
    expect(adr).toContain(BLIVRE.sha256Texto);
  });
});

describe("conversão VPL → linhas", () => {
  it("converte linhas, ignora BOM e CRLF, e deriva a estrutura (só números)", () => {
    const r = analisarVpl(ficticio, base);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.linhas.map((l) => [l.livro, l.capitulo, l.numero])).toEqual([["genesis", 1, 1], ["genesis", 1, 2], ["genesis", 2, 1], ["exodo", 1, 1], ["levitico", 1, 1]]);
    expect(r.linhas[0].texto).toBe("Texto fictício um.");
    expect(JSON.stringify(r.estrutura)).not.toContain("fictício");
  });
  it.each([
    ["linha fora do padrão", vpl(["GEN 1:1 a", "isto não é VPL"])],
    ["livro fora de ordem", vpl(["EXO 1:1 a", "GEN 1:1 b", "LEV 1:1 c"])],
    ["versículo repetido", vpl(["GEN 1:1 a", "GEN 1:1 b", "EXO 1:1 c", "LEV 1:1 d"])],
    ["capítulo pulado", vpl(["GEN 1:1 a", "GEN 3:1 b", "EXO 1:1 c", "LEV 1:1 d"])],
    ["texto vazio", vpl(["GEN 1:1  ", "EXO 1:1 c", "LEV 1:1 d"])],
  ])("recusa %s", (_n, texto) => {
    expect(analisarVpl(texto, { ...base, versiculosEsperados: 4 }).ok).toBe(false);
  });
  it("recusa contagem diferente da esperada", () => {
    expect(analisarVpl(ficticio, { ...base, versiculosEsperados: 6 }).ok).toBe(false);
  });
});

describe("importação da BLIVRE (digest fixado, sem gate de autorização escrita)", () => {
  const gravador = () => {
    const gravadas: LinhaDeVersiculo[] = [];
    const g: Gravador = { substituir: async (_v, _r, l) => void gravadas.push(...l) };
    return { g, gravadas };
  };
  it("só aceita o arquivo cujo SHA-256 está fixado; qualquer outro para sem gravar", async () => {
    const { g, gravadas } = gravador();
    const r = await importarBlivreVpl({ ...base, conteudo: ficticio, gravador: g });
    expect(r).toMatchObject({ ok: false });
    expect(gravadas).toHaveLength(0);
  });
  it("com o digest certo, grava em lote e reimporta de forma idempotente; modo seco não grava", async () => {
    const { g, gravadas } = gravador();
    const e = { ...base, conteudo: ficticio, sha256Esperado: sha256De(ficticio), gravador: g };
    expect(await importarBlivreVpl({ ...e, seco: true })).toMatchObject({ ok: true, versiculos: 5, gravado: false });
    expect(gravadas).toHaveLength(0);
    expect(await importarBlivreVpl(e)).toMatchObject({ ok: true, versiculos: 5, gravado: true });
    expect(gravadas).toHaveLength(5);
  });
  it("arquivo adulterado (mesmo formato, outro conteúdo) é recusado", async () => {
    const { g, gravadas } = gravador();
    const r = await importarBlivreVpl({ ...base, conteudo: ficticio.replace("um", "UM"), sha256Esperado: sha256De(ficticio), gravador: g });
    expect(r).toMatchObject({ ok: false });
    expect(gravadas).toHaveLength(0);
  });
});

describe("publicação e crédito (CC BY 3.0 BR)", () => {
  it("o catálogo publicado é só a BLIVRE TR, com 66 livros e 31 102 versículos", () => {
    const c = catalogoPublicado();
    expect(c.versoes).toEqual([BLIVRE_VERSAO]);
    const total = ESTRUTURA_BLIVRE.livros.flatMap((l) => l.capitulos).reduce((n, cap) => n + cap.numeros.length, 0);
    expect(ESTRUTURA_BLIVRE.livros).toHaveLength(66);
    expect(total).toBe(BLIVRE.versiculosEsperados);
    expect(ESTRUTURA_BLIVRE.livros.map((l) => l.livro)).toEqual(LIVROS.map((l) => l.id));
  });
  it("o crédito preserva nome, autores, fonte, URI, licença e informa a adaptação; não sugere apoio dos autores", () => {
    for (const t of ["Bíblia Livre (BLIVRE)", "Diego Santos, Mario Sérgio, e Marco Teles", "http://sites.google.com/site/biblialivre/", "fevereiro de 2018", "Creative Commons Atribuição 3.0 Brasil", "http://creativecommons.org/licenses/by/3.0/br/", "Reprodução permitida desde que devidamente mencionados fonte e autores", "VPL"])
      expect(BLIVRE_ATRIBUICAO).toContain(t);
    expect(BLIVRE_ATRIBUICAO).not.toMatch(/apoio|endoss|patroc|aprovad/i);
  });
  it("o leitor mostra o crédito com links clicáveis para a fonte e a licença", () => {
    const versoes = versoesPublicadas();
    const h = renderToStaticMarkup(createElement(LeitorBiblia, { versoes, catalogo: catalogoPublicado(), versao: BLIVRE_VERSAO, livro: "joao", capitulo: 3, unidades: [{ numero: 1, texto: "Texto fictício." }] }));
    expect(h).toContain("data-atribuicao");
    expect(h).toContain(`href="${BLIVRE_LINKS.fonte}"`);
    expect(h).toContain(`href="${BLIVRE_LINKS.licenca}"`);
    expect(h).toContain("Diego Santos");
  });
  it("CreditoBiblia sem links mostra só o texto", () => {
    expect(renderToStaticMarkup(createElement(CreditoBiblia, { atribuicao: "Crédito fictício." }))).not.toContain("<a ");
    expect(IDENTIDADES_PUBLICADAS[BLIVRE_VERSAO].links).toHaveLength(2);
  });
});

describe("migração do catálogo gerada", () => {
  const sql = readFileSync("supabase/migrations/20261219120010_biblia_blivre_catalogo.sql", "utf8");
  const q = (t: string) => `'${t.replaceAll("'", "''")}'`;
  it("tem a mesma identidade e crédito do TypeScript e publica a revisão", () => {
    for (const v of Object.values(BLIVRE_CATALOGO)) expect(sql).toContain(q(v));
    expect(sql).toMatch(/true\);\s*$/);
  });
  it("a estrutura da migração é a do TypeScript e não contém texto (só números)", () => {
    const json = /'(\{"esquema":1[\s\S]*\})'::jsonb/.exec(sql)?.[1];
    expect(json).toBeDefined();
    expect(JSON.parse(json!)).toEqual(JSON.parse(JSON.stringify(ESTRUTURA_BLIVRE).replace('"versao":"blivre-2018-tr",', "").replace(/^\{/, '{"esquema":1,')));
    expect(sql.length).toBeLessThan(200_000);
  });
});

describe("SQL de importação para outros ambientes (T074)", () => {
  it("transação única, idempotente, COPY escapado e conferência de contagem; sem credencial", () => {
    const linhas = [
      { versao: "teste-vpl", revisao: "r1", livro: "genesis", capitulo: 1, numero: 1, texto: "Texto fictício\tcom tab e \\ barra." },
      { versao: "teste-vpl", revisao: "r1", livro: "genesis", capitulo: 1, numero: 2, texto: "Texto fictício dois." },
    ];
    const sql = gerarSqlDeImportacao("teste-vpl", "r1", linhas);
    expect(sql).toMatch(/^-- .*\nbegin;\ndelete from public\.biblia_versiculos where versao = 'teste-vpl' and revisao = 'r1';\ncopy /);
    expect(sql).toContain("Texto fictício\\tcom tab e \\\\ barra.");
    expect(sql).toContain("\\.\n");
    expect(sql).toContain("<> 2 then raise exception 'contagem_inesperada'");
    expect(sql.trimEnd().endsWith("commit;")).toBe(true);
    expect(sql).not.toMatch(/password|postgres(ql)?:\/\/|service_role_key/i);
  });
  it("recusa versão ou revisão com caracteres perigosos", () => {
    expect(() => gerarSqlDeImportacao("x'; drop table t;--", "r1", [])).toThrow();
    expect(() => gerarSqlDeImportacao("teste-vpl", "r1'; --", [])).toThrow();
  });
});

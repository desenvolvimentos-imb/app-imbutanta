import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ESCOPO_EXIGIDO,
  VERSOES_SOB_PERMISSAO,
  analisarCorpus,
  importarCorpus,
  sha256De,
  verificarAutorizacao,
  type Gravador,
  type LinhaDeVersiculo,
  type RegistroDeVersoes,
} from "../../scripts/biblia/importar-corpus";

// Tudo FICTÍCIO: três "livros" de mentira (o importador usa a ordem canônica só para dar o id; o texto aqui não é bíblico).
const ficticio = [
  { abbrev: "a", name: "Livro Um", chapters: [["alfa um", "alfa dois"], ["alfa tres"]] },
  { abbrev: "b", name: "Livro Dois", chapters: [["beta um"]] },
  { abbrev: "c", name: "Livro Tres", chapters: [["gama um", "gama dois", "gama tres"]] },
];
const conteudo = JSON.stringify(ficticio);
const REGISTRO: RegistroDeVersoes = { "teste-a": { versao: "teste-a", titular: "Titular Ficticio", sha256: sha256De(conteudo) } };
const autorizacao = {
  versao: "teste-a",
  titular: "Titular Ficticio",
  licenca_escrita: "Documento fictício 0001",
  escopos: [ESCOPO_EXIGIDO],
  concedida_em: "2026-12-19",
  registrado_por: "Mantenedor Ficticio",
  sha256: sha256De(conteudo),
};
const gravador = () => {
  const gravadas: LinhaDeVersiculo[] = [];
  const g: Gravador = { substituir: async (_v, _r, l) => void gravadas.push(...l) };
  return { g, gravadas };
};
const base = { versao: "teste-a", revisao: "r1", conteudo, registro: REGISTRO, livrosEsperados: 3 };

describe("registro das versões de entrega (ADR 0042)", () => {
  it("só NVI e NTLH, com os SHA-256 registrados; BLIVRE e Almeida não são versões de entrega", () => {
    expect(Object.keys(VERSOES_SOB_PERMISSAO)).toEqual(["nvi", "ntlh"]);
    expect(VERSOES_SOB_PERMISSAO.nvi.sha256).toBe("cdb6561abaf060002334b4b2ab00bbd8a1f448cfc25ee167490bc0cc3e879628");
    expect(VERSOES_SOB_PERMISSAO.ntlh.sha256).toBe("189f042fb52e41a5b92e6428defb1aae0a33a14571c0e9c0cf1085096af18b34");
    expect(verificarAutorizacao({}, "blivre-2018-tr", "x").join()).toContain("versão desconhecida");
  });
  it("o ADR 0042 registra os mesmos digests (fonte única conferida)", () => {
    const adr = readFileSync("docs/decisions/0042-biblia-nvi-ntlh-escopo.md", "utf8");
    expect(adr).toContain(VERSOES_SOB_PERMISSAO.nvi.sha256);
    expect(adr).toContain(VERSOES_SOB_PERMISSAO.ntlh.sha256);
  });
});

describe("gate de autorização", () => {
  it("sem autorização, nada é interpretado nem gravado", async () => {
    const { g, gravadas } = gravador();
    const r = await importarCorpus({ ...base, autorizacao: undefined, gravador: g });
    expect(r).toMatchObject({ ok: false, etapa: "autorizacao" });
    expect(gravadas).toHaveLength(0);
  });
  it("recusa titular errado, escopo ausente, digest diferente e MIT como licença", () => {
    const sha = sha256De(conteudo);
    expect(verificarAutorizacao({ ...autorizacao, titular: "Outro" }, "teste-a", sha, REGISTRO).join()).toContain("titular");
    expect(verificarAutorizacao({ ...autorizacao, escopos: ["leitura"] }, "teste-a", sha, REGISTRO).join()).toContain("escopo");
    expect(verificarAutorizacao(autorizacao, "teste-a", sha256De("outro arquivo"), REGISTRO).join()).toContain("SHA-256");
    expect(verificarAutorizacao({ ...autorizacao, licenca_escrita: "MIT" }, "teste-a", sha, REGISTRO).join()).toContain("MIT");
    expect(verificarAutorizacao({ ...autorizacao, licenca_escrita: "" }, "teste-a", sha, REGISTRO).join()).toContain("licença escrita");
  });
  it("com o registro real, o digest fictício nunca passa (NVI/NTLH exigem o asset exato)", async () => {
    const { g, gravadas } = gravador();
    const r = await importarCorpus({ versao: "nvi", revisao: "r1", conteudo, autorizacao: { ...autorizacao, versao: "nvi", titular: "Biblica" }, gravador: g });
    expect(r.ok).toBe(false);
    expect(gravadas).toHaveLength(0);
  });
});

describe("importação com autorização (fixtures fictícias)", () => {
  it("grava uma linha por versículo e devolve a estrutura só com números", async () => {
    const { g, gravadas } = gravador();
    const r = await importarCorpus({ ...base, autorizacao, gravador: g });
    expect(r).toMatchObject({ ok: true, versiculos: 7, gravado: true });
    expect(gravadas).toHaveLength(7);
    expect(gravadas[0]).toEqual({ versao: "teste-a", revisao: "r1", livro: "genesis", capitulo: 1, numero: 1, texto: "alfa um" });
    if (r.ok) {
      expect(r.estrutura.livros[0]).toEqual({ livro: "genesis", capitulos: [{ capitulo: 1, numeros: [1, 2] }, { capitulo: 2, numeros: [1] }] });
      expect(JSON.stringify(r.estrutura)).not.toContain("alfa");
    }
  });
  it("modo seco valida e conta sem gravar", async () => {
    const { g, gravadas } = gravador();
    const r = await importarCorpus({ ...base, autorizacao, gravador: g, seco: true });
    expect(r).toMatchObject({ ok: true, versiculos: 7, gravado: false });
    expect(gravadas).toHaveLength(0);
  });
  it("formato inesperado falha fechado, sem gravar", async () => {
    const { g, gravadas } = gravador();
    const ruim = JSON.stringify([{ name: "x", verses: ["a"] }, ficticio[1], ficticio[2]]);
    const reg: RegistroDeVersoes = { "teste-a": { versao: "teste-a", titular: "Titular Ficticio", sha256: sha256De(ruim) } };
    const r = await importarCorpus({ ...base, conteudo: ruim, registro: reg, autorizacao: { ...autorizacao, sha256: sha256De(ruim) }, gravador: g });
    expect(r).toMatchObject({ ok: false, etapa: "formato" });
    expect(gravadas).toHaveLength(0);
  });
  it("analisarCorpus recusa número errado de livros, versículo vazio e texto grande demais", () => {
    expect(analisarCorpus(ficticio, { versao: "teste-a", revisao: "r1" }).ok).toBe(false); // espera 66
    expect(analisarCorpus([{ chapters: [[""]] }], { versao: "teste-a", revisao: "r1", livrosEsperados: 1 }).ok).toBe(false);
    expect(analisarCorpus([{ chapters: [["x".repeat(5001)]] }], { versao: "teste-a", revisao: "r1", livrosEsperados: 1 }).ok).toBe(false);
    expect(analisarCorpus({}, { versao: "teste-a", revisao: "r1" }).ok).toBe(false);
  });
});

describe("repositório público: nada real no Git", () => {
  it("dados-locais/ é ignorado e não há JSON de NVI/NTLH versionado", () => {
    expect(readFileSync(".gitignore", "utf8")).toMatch(/^\/dados-locais\/$/m);
    const rastreados = execSync("git ls-files --cached --others --exclude-standard", { encoding: "utf8" }).split("\n");
    expect(rastreados.filter((f) => /(^|\/)(nvi|ntlh)[^/]*\.json$/i.test(f) || f.startsWith("dados-locais/"))).toEqual([]);
    expect(rastreados.filter((f) => f.startsWith(["public", "biblia/"].join("/")) && !f.endsWith(".gitkeep"))).toEqual([]);
  });
});

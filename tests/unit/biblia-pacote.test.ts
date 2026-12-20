import { describe, expect, it } from "vitest";
import { digestDe, validarPacote, VERSOES_LIBERADAS } from "../../scripts/biblia/validar-pacote";
import { capituloFicticio, ESTRUTURA_TESTE_A, indiceFicticio, manifestoFicticioBase, REVISAO_TESTE } from "../fixtures/biblia";

/** Monta um pacote fictício completo em memória (arquivos como texto). */
function pacote(versao = "teste-a") {
  const arquivos = new Map<string, string>();
  const base = `${versao}/${REVISAO_TESTE}`;
  const estrutura = { ...ESTRUTURA_TESTE_A, versao };
  arquivos.set(`${base}/indice.json`, JSON.stringify(indiceFicticio(estrutura)));
  for (const l of estrutura.livros) {
    for (const c of l.capitulos) arquivos.set(`${base}/livros/${l.livro}/${c.capitulo}.json`, JSON.stringify(capituloFicticio(estrutura, l.livro, c.capitulo)));
  }
  const lista = [...arquivos].map(([caminho, c]) => ({ caminho, bytes: Buffer.byteLength(c), digest: digestDe(c) }));
  const manifesto = { ...manifestoFicticioBase(versao), arquivos: lista, bytes_totais: lista.reduce((s, a) => s + a.bytes, 0) };
  return { manifesto, arquivos };
}
const ler = (m: Map<string, string>) => (c: string) => m.get(c);

describe("validação do pacote público (FR-016/017)", () => {
  it("pacote fictício íntegro passa (com permitirTeste)", () => {
    const { manifesto, arquivos } = pacote();
    expect(validarPacote(manifesto, ler(arquivos), { permitirTeste: true })).toEqual([]);
  });

  it("fail-closed: nenhuma versão real está liberada hoje e fixture só passa com a opção explícita", () => {
    expect(VERSOES_LIBERADAS).toEqual([]);
    const { manifesto, arquivos } = pacote();
    expect(validarPacote(manifesto, ler(arquivos)).join("\n")).toMatch(/não está liberada/);
    const real = pacote("blivre-2018-tr");
    expect(validarPacote(real.manifesto, ler(real.arquivos), { permitirTeste: true }).join("\n")).toMatch(/não está liberada/);
    const almeida = pacote("almeida-1911");
    expect(validarPacote(almeida.manifesto, ler(almeida.arquivos), { permitirTeste: true }).join("\n")).toMatch(/não está liberada/);
  });

  it.each(["licenca", "fonte", "verificado_em", "atribuicao", "evidencias", "alteracoes", "revisao"] as const)(
    "rejeita manifesto sem %s",
    (campo) => {
      const { manifesto, arquivos } = pacote();
      const sem: Record<string, unknown> = { ...manifesto };
      delete sem[campo];
      expect(validarPacote(sem, ler(arquivos), { permitirTeste: true }).length).toBeGreaterThan(0);
    },
  );

  it("rejeita campos vazios, data inválida e caminhos inseguros", () => {
    const { manifesto, arquivos } = pacote();
    const t = { permitirTeste: true };
    expect(validarPacote({ ...manifesto, licenca: "" }, ler(arquivos), t).length).toBeGreaterThan(0);
    expect(validarPacote({ ...manifesto, verificado_em: "ontem" }, ler(arquivos), t).length).toBeGreaterThan(0);
    for (const caminho of ["../fora.json", "/abs.json", "https://exemplo.com/a.json", "a//b.json", "a/b.html"]) {
      const ruim = { ...manifesto, arquivos: [{ ...manifesto.arquivos[0], caminho }, ...manifesto.arquivos.slice(1)] };
      expect(validarPacote(ruim, ler(arquivos), t).length, caminho).toBeGreaterThan(0);
    }
  });

  it("detecta arquivo ausente, adulterado e totais errados", () => {
    const { manifesto, arquivos } = pacote();
    const t = { permitirTeste: true };
    const alvo = manifesto.arquivos[1].caminho;
    const faltando = new Map(arquivos);
    faltando.delete(alvo);
    expect(validarPacote(manifesto, ler(faltando), t).join("\n")).toMatch(/arquivo ausente/);
    const adulterado = new Map(arquivos).set(alvo, arquivos.get(alvo)!.replace("fictício", "outro  "));
    expect(validarPacote(manifesto, ler(adulterado), t).join("\n")).toMatch(/integridade divergente/);
    expect(validarPacote({ ...manifesto, bytes_totais: 1 }, ler(arquivos), t).join("\n")).toMatch(/bytes_totais/);
  });

  it("detecta capítulo cujos números divergem do índice e HTML no texto", () => {
    const { manifesto, arquivos } = pacote();
    const caminho = manifesto.arquivos.find((a) => a.caminho.endsWith("joao/3.json"))!.caminho;
    const cap = JSON.parse(arquivos.get(caminho)!);
    cap.unidades.pop();
    const novo = JSON.stringify(cap);
    const m2 = { ...manifesto, arquivos: manifesto.arquivos.map((a) => (a.caminho === caminho ? { ...a, bytes: Buffer.byteLength(novo), digest: digestDe(novo) } : a)) };
    m2.bytes_totais = m2.arquivos.reduce((s, a) => s + a.bytes, 0);
    expect(validarPacote(m2, ler(new Map(arquivos).set(caminho, novo)), { permitirTeste: true }).join("\n")).toMatch(/números divergem/);

    cap.unidades[0].texto = "<b>html</b>";
    const html = JSON.stringify(cap);
    const m3 = { ...m2, arquivos: m2.arquivos.map((a) => (a.caminho === caminho ? { ...a, bytes: Buffer.byteLength(html), digest: digestDe(html) } : a)) };
    m3.bytes_totais = m3.arquivos.reduce((s, a) => s + a.bytes, 0);
    expect(validarPacote(m3, ler(new Map(arquivos).set(caminho, html)), { permitirTeste: true }).join("\n")).toMatch(/HTML/);
  });
});

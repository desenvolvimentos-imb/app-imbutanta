// VALIDADOR DE PACOTE PÚBLICO DA BÍBLIA (feature 030, T012, FR-016/017). Puro: recebe o manifesto e uma função que lê os arquivos
// do pacote; devolve a lista de problemas (vazia = íntegro). NÃO baixa nada e NÃO lê corpus por conta própria.
//
// Gate fail-closed (contracts/conteudo-e-licencas.md): uma versão REAL só passa se estiver em `VERSOES_LIBERADAS`. Hoje a lista é
// vazia: NVI e NTLH aguardam T004 (gate G-NVI-NTLH, licença escrita de Biblica e SBB; ADR 0042), a BLIVRE é futura e a Almeida 1911 está fora. Versões de fixture usam o
// prefixo `teste-` e só são aceitas com `permitirTeste`.
import { createHash } from "node:crypto";
import { manifestoSchema, indiceSchema, capituloSchema, type Manifesto } from "../../src/lib/biblia/validacao";

/** Versões reais liberadas para publicação. VAZIA até o gate G-NVI-NTLH (T004) ser comprovado e registrado. */
export const VERSOES_LIBERADAS: readonly string[] = [];

export type OpcoesDeValidacao = { permitirTeste?: boolean; versoesLiberadas?: readonly string[] };

export const digestDe = (conteudo: string | Uint8Array): string => `sha256-${createHash("sha256").update(conteudo).digest("hex")}`;

/** `lerArquivo(caminho)` devolve o conteúdo do arquivo relativo ao pacote, ou `undefined` se não existe. */
export function validarPacote(
  manifesto: unknown,
  lerArquivo: (caminho: string) => string | undefined,
  opcoes: OpcoesDeValidacao = {},
): string[] {
  const m = manifestoSchema.safeParse(manifesto);
  if (!m.success) return m.error.issues.map((i) => `manifesto: ${i.path.join(".") || "(raiz)"}: ${i.message}`);
  const man: Manifesto = m.data;
  const problemas: string[] = [];

  const liberadas = opcoes.versoesLiberadas ?? VERSOES_LIBERADAS;
  const teste = man.versao.startsWith("teste-");
  if (teste ? !opcoes.permitirTeste : !liberadas.includes(man.versao)) {
    problemas.push(`versão ${man.versao} não está liberada para publicação (gate de conteúdo: T004/B-01)`);
  }
  if (!teste && /^https?:\/\//i.test(man.fonte) === false) problemas.push("fonte de versão real deve ser um endereço oficial (https)");

  const caminhos = new Set<string>();
  let soma = 0;
  for (const a of man.arquivos) {
    if (caminhos.has(a.caminho)) problemas.push(`arquivo repetido: ${a.caminho}`);
    caminhos.add(a.caminho);
    soma += a.bytes;
    const conteudo = lerArquivo(a.caminho);
    if (conteudo === undefined) {
      problemas.push(`arquivo ausente: ${a.caminho}`);
      continue;
    }
    if (Buffer.byteLength(conteudo) !== a.bytes) problemas.push(`tamanho divergente: ${a.caminho}`);
    if (digestDe(conteudo) !== a.digest) problemas.push(`integridade divergente: ${a.caminho}`);
  }
  if (soma !== man.bytes_totais) problemas.push("bytes_totais não confere com a soma dos arquivos");
  if (!caminhos.has(man.indice)) problemas.push("o índice não está listado em `arquivos`");

  // Índice e capítulos: formato, identidade e consistência com o índice.
  const bruto = lerArquivo(man.indice);
  if (bruto !== undefined) {
    let indice;
    try {
      indice = indiceSchema.safeParse(JSON.parse(bruto));
    } catch {
      problemas.push("índice: JSON inválido");
    }
    if (indice) {
      if (!indice.success) problemas.push(...indice.error.issues.map((i) => `índice: ${i.path.join(".")}: ${i.message}`));
      else {
        if (indice.data.versao !== man.versao || indice.data.revisao !== man.revisao) problemas.push("índice não corresponde à versão/revisão do manifesto");
        const aprovados = new Set(man.arquivos.map((a) => a.caminho));
        for (const l of indice.data.livros) {
          for (const c of l.capitulos) {
            const caminho = `${man.versao}/${man.revisao}/livros/${l.livro}/${c.capitulo}.json`;
            if (!aprovados.has(caminho)) {
              problemas.push(`capítulo do índice sem arquivo no manifesto: ${caminho}`);
              continue;
            }
            const txt = lerArquivo(caminho);
            if (txt === undefined) continue;
            let cap;
            try {
              cap = capituloSchema.safeParse(JSON.parse(txt));
            } catch {
              problemas.push(`${caminho}: JSON inválido`);
              continue;
            }
            if (!cap.success) problemas.push(...cap.error.issues.map((i) => `${caminho}: ${i.path.join(".")}: ${i.message}`));
            else {
              const reais = [...new Set(cap.data.unidades.map((u) => u.numero))];
              if (cap.data.versao !== man.versao || cap.data.revisao !== man.revisao || cap.data.livro !== l.livro || cap.data.capitulo !== c.capitulo)
                problemas.push(`${caminho}: identidade não confere com o índice`);
              if (JSON.stringify(reais) !== JSON.stringify(c.numeros)) problemas.push(`${caminho}: números divergem do índice`);
            }
          }
        }
      }
    }
  }
  return problemas;
}

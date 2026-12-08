// Feature 014, T033 (RF-010): para cada item do documento, o valor aparece na tela, no arquivo de leitura e no arquivo estruturado. A "tela" é o
// próprio documento (a página só o desenha); o teste prova que os dois arquivos não perdem nem inventam nada em relação a ele.
import { describe, expect, it } from "vitest";
import { montarDocumento } from "@/lib/meus-dados/documento";
import { gerarArquivoLeitura, escapar } from "@/lib/meus-dados/arquivo-leitura";
import { gerarArquivoEstruturado } from "@/lib/meus-dados/arquivo-estruturado";
import { respostaFicticia } from "./resposta-ficticia";

describe("equivalência entre tela e arquivos", () => {
  const doc = montarDocumento(respostaFicticia());
  const html = gerarArquivoLeitura(doc, "2026-12-08T17:32:10+00:00");
  const json = JSON.parse(gerarArquivoEstruturado(doc, "2026-12-08T14:32:10-03:00"));

  it("cada valor do documento está no arquivo de leitura, e cada texto de seção também", () => {
    for (const s of doc.secoes) {
      expect(html).toContain(escapar(s.titulo));
      expect(html).toContain(escapar(s.paraQueServe));
      expect(html).toContain(escapar(s.comoCorrigirOuApagar));
      for (const b of s.blocos) for (const item of b.itens) for (const campo of item) expect(html).toContain(escapar(campo.valor));
    }
  });

  it("cada valor bruto do documento está no arquivo estruturado, na seção e no bloco certos", () => {
    for (const s of doc.secoes) {
      const dados = json.secoes[s.id].dados;
      expect(json.secoes[s.id].titulo).toBe(s.titulo);
      for (const b of s.blocos) {
        const alvo = s.blocos.length === 1 && b.tipo === "registro" ? [dados] : dados[b.chave];
        expect(alvo.length).toBe(b.itens.length);
        b.itens.forEach((item, i) => item.forEach((campo) => expect(alvo[i][campo.chave]).toEqual(campo.bruto)));
      }
    }
  });
});

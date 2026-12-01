// T038: mesma entrada, mesmo resultado (RF-017), inclusive quando a ORDEM dos dados de entrada muda.
import { describe, expect, it } from "vitest";
import { gerar } from "@/lib/louvor/gerar";
import { cenarioAleatorio, criarSorteio } from "./fabrica";

describe("determinismo do gerador", () => {
  it("rodar duas vezes com os mesmos dados dá resultado idêntico (profundo, com a ordem das listas)", () => {
    for (const semente of [1, 2, 3, 4, 5]) {
      const c = cenarioAleatorio(criarSorteio(semente));
      expect(JSON.stringify(gerar(c.dados, c.pedido))).toBe(JSON.stringify(gerar(c.dados, c.pedido)));
    }
  });

  it("embaralhar a ordem de pessoas, respostas, grupos e dependências não muda o resultado", () => {
    for (const semente of [11, 12, 13, 14]) {
      const c = cenarioAleatorio(criarSorteio(semente));
      const sorteio = criarSorteio(semente * 7 + 1);
      const embaralhado = {
        ...c.dados,
        pessoas: sorteio.embaralhar(c.dados.pessoas).map((p) => ({ ...p, aptidoes: sorteio.embaralhar(p.aptidoes) })),
        funcoes: sorteio.embaralhar(c.dados.funcoes),
        grupos: sorteio.embaralhar(c.dados.grupos),
        dependencias: sorteio.embaralhar(c.dados.dependencias),
        restricoesMes: sorteio.embaralhar(c.dados.restricoesMes),
        escalas: sorteio.embaralhar(c.dados.escalas),
        regras: sorteio.embaralhar(c.dados.regras),
        consultas: c.dados.consultas.map((q) => ({ ...q, datas: sorteio.embaralhar(q.datas) })),
      };
      const pedido = { ...c.pedido, datas: sorteio.embaralhar(c.pedido.datas) };
      expect(JSON.stringify(gerar(embaralhado, pedido))).toBe(JSON.stringify(gerar(c.dados, c.pedido)));
    }
  });
});

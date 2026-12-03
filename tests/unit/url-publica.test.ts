// Endereços e parâmetros da página pública de informativos (feature 008).
// Tudo aqui é função pura: valida o que vem do endereço ANTES de qualquer consulta ao banco.
import { describe, expect, it } from "vitest";
import {
  baseDaRequisicao,
  caminhoImagemPublica,
  caminhoInformativoPublico,
  CAMINHO_PUBLICO,
  ehRotaPublicaDeInformativos,
  ehUuid,
  lerLimitePublico,
} from "@/lib/informativos/url-publica";

const ID = "3f2c9a52-7d1e-4c0b-9a5e-6b1d2c3e4f50";

describe("ehUuid", () => {
  it("aceita um UUID (maiúsculas ou minúsculas)", () => {
    expect(ehUuid(ID)).toBe(true);
    expect(ehUuid(ID.toUpperCase())).toBe(true);
  });

  it.each(["", " ", "abc", "../", "%00", "1 or 1=1", `${ID}x`, ` ${ID}`, `${ID}\n`, "00000000-0000-0000-0000-00000000000"])(
    "recusa %j",
    (valor) => {
      expect(ehUuid(valor)).toBe(false);
    },
  );

  it("recusa o que não é texto", () => {
    expect(ehUuid(undefined)).toBe(false);
    expect(ehUuid(null)).toBe(false);
    expect(ehUuid(42)).toBe(false);
  });
});

describe("lerLimitePublico", () => {
  it("devolve 10 quando ausente, lixo, negativo ou zero", () => {
    for (const v of [undefined, "", "abc", "-10", "0", "1e2", "10.5", "NaN", "  "]) {
      expect(lerLimitePublico(v)).toBe(10);
    }
  });

  it("mantém os múltiplos de 10 de 10 a 100", () => {
    for (let n = 10; n <= 100; n += 10) expect(lerLimitePublico(String(n))).toBe(n);
  });

  it("limita acima de 100", () => {
    expect(lerLimitePublico("110")).toBe(100);
    expect(lerLimitePublico("100000")).toBe(100);
  });

  it("sobe valores quebrados ao próximo múltiplo de 10", () => {
    expect(lerLimitePublico("15")).toBe(20);
    expect(lerLimitePublico("1")).toBe(10);
    expect(lerLimitePublico("91")).toBe(100);
  });

  it("usa o primeiro valor quando o parâmetro se repete", () => {
    expect(lerLimitePublico(["30", "50"])).toBe(30);
  });
});

describe("caminhos públicos", () => {
  it("monta o endereço permanente do informativo", () => {
    expect(CAMINHO_PUBLICO).toBe("/informativos-publicos");
    expect(caminhoInformativoPublico(ID)).toBe(`/informativos-publicos/${ID}`);
  });

  it("monta o endereço da imagem, com o tamanho e a versão", () => {
    expect(caminhoImagemPublica(ID, "miniatura", "2026-11-30T10:00:00+00:00")).toBe(
      `/informativos-publicos/${ID}/imagem?t=miniatura&v=2026-11-30T10%3A00%3A00%2B00%3A00`,
    );
    expect(caminhoImagemPublica(ID, "leitura", "a b&c")).toBe(`/informativos-publicos/${ID}/imagem?t=leitura&v=a%20b%26c`);
  });

  it("sem versão, não põe o v", () => {
    expect(caminhoImagemPublica(ID, "leitura", null)).toBe(`/informativos-publicos/${ID}/imagem?t=leitura`);
  });
});

describe("ehRotaPublicaDeInformativos", () => {
  it.each(["/informativos-publicos", "/informativos-publicos/", `/informativos-publicos/${ID}`, `/informativos-publicos/${ID}/imagem`])(
    "é verdadeira para %s",
    (caminho) => {
      expect(ehRotaPublicaDeInformativos(caminho)).toBe(true);
    },
  );

  it.each(["/informativos", `/informativos/${ID}`, "/informativos-publicosx", "/x/informativos-publicos", "/", "/entrar"])(
    "é falsa para %s",
    (caminho) => {
      expect(ehRotaPublicaDeInformativos(caminho)).toBe(false);
    },
  );
});

describe("baseDaRequisicao", () => {
  const cab = (obj: Record<string, string>) => new Headers(obj);

  it("usa x-forwarded-proto e x-forwarded-host", () => {
    expect(baseDaRequisicao(cab({ "x-forwarded-proto": "https", "x-forwarded-host": "imbutanta.example", host: "interno:3000" }))).toBe(
      "https://imbutanta.example",
    );
  });

  it("cai no host quando não há x-forwarded-host", () => {
    expect(baseDaRequisicao(cab({ host: "localhost:3001" }))).toBe("http://localhost:3001");
    expect(baseDaRequisicao(cab({ host: "app.example.com" }))).toBe("https://app.example.com");
  });

  it("sem cabeçalhos, usa http://localhost:3000", () => {
    expect(baseDaRequisicao(cab({}))).toBe("http://localhost:3000");
  });
});

import { describe, expect, it } from "vitest";
import {
  calcularDimensoes,
  conferirArquivoOriginal,
  conferirAssinaturaJpeg,
  conferirTamanhos,
  escolherQualidade,
  MAX_BYTES_LEITURA,
  MAX_BYTES_MINIATURA,
  MAX_BYTES_ORIGINAL,
} from "@/lib/informativos/imagem";

describe("conferirAssinaturaJpeg", () => {
  it("aceita a assinatura de JPEG (ffd8ff)", () => {
    expect(conferirAssinaturaJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]))).toBe(true);
    expect(conferirAssinaturaJpeg(new Uint8Array([0xff, 0xd8, 0xff]))).toBe(true);
  });
  it("recusa PNG, WebP, SVG, texto e vazio", () => {
    expect(conferirAssinaturaJpeg(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(false);
    expect(conferirAssinaturaJpeg(new TextEncoder().encode("RIFF....WEBPVP8 "))).toBe(false);
    expect(conferirAssinaturaJpeg(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>"))).toBe(false);
    expect(conferirAssinaturaJpeg(new TextEncoder().encode("texto qualquer"))).toBe(false);
    expect(conferirAssinaturaJpeg(new Uint8Array([]))).toBe(false);
    expect(conferirAssinaturaJpeg(new Uint8Array([0xff, 0xd8]))).toBe(false);
  });
});

describe("conferirTamanhos", () => {
  it("aceita até 500 KB na leitura e 60 KB na miniatura", () => {
    expect(MAX_BYTES_LEITURA).toBe(512000);
    expect(MAX_BYTES_MINIATURA).toBe(61440);
    expect(conferirTamanhos(512000, 61440)).toBe(true);
    expect(conferirTamanhos(1, 1)).toBe(true);
  });
  it("recusa acima do teto, em qualquer das duas", () => {
    expect(conferirTamanhos(512001, 100)).toBe(false);
    expect(conferirTamanhos(100, 61441)).toBe(false);
  });
  it("recusa vazio", () => {
    expect(conferirTamanhos(0, 100)).toBe(false);
    expect(conferirTamanhos(100, 0)).toBe(false);
  });
});

describe("calcularDimensoes", () => {
  it("reduz mantendo a proporção, pelo lado maior", () => {
    expect(calcularDimensoes(4000, 3000, 1280)).toEqual({ largura: 1280, altura: 960 });
    expect(calcularDimensoes(3000, 4000, 1280)).toEqual({ largura: 960, altura: 1280 });
    expect(calcularDimensoes(4000, 3000, 320)).toEqual({ largura: 320, altura: 240 });
  });
  it("não amplia imagem pequena", () => {
    expect(calcularDimensoes(800, 600, 1280)).toEqual({ largura: 800, altura: 600 });
    expect(calcularDimensoes(1280, 720, 1280)).toEqual({ largura: 1280, altura: 720 });
  });
  it("nunca devolve lado menor que 1", () => {
    expect(calcularDimensoes(10000, 2, 320)).toEqual({ largura: 320, altura: 1 });
  });
  it("recusa dimensões inválidas", () => {
    expect(() => calcularDimensoes(0, 100, 1280)).toThrow();
    expect(() => calcularDimensoes(100, -1, 1280)).toThrow();
    expect(() => calcularDimensoes(Number.NaN, 100, 1280)).toThrow();
  });
});

describe("escolherQualidade", () => {
  it("devolve a primeira qualidade (a mais alta) que cabe no teto", async () => {
    const chamadas: number[] = [];
    // codificador falso: tamanho proporcional à qualidade (1 MB na qualidade 1)
    const codificar = async (q: number) => {
      chamadas.push(q);
      return Math.round(q * 1_000_000);
    };
    const r = await escolherQualidade(codificar, 500_000);
    expect(r.coube).toBe(true);
    expect(r.tamanho).toBeLessThanOrEqual(500_000);
    // tentou da mais alta para a mais baixa e parou na primeira que coube
    expect(chamadas).toEqual([...chamadas].sort((a, b) => b - a));
    expect(r.qualidade).toBe(chamadas[chamadas.length - 1]);
  });
  it("já na primeira qualidade se couber", async () => {
    const chamadas: number[] = [];
    const r = await escolherQualidade(async (q) => {
      chamadas.push(q);
      return 10;
    }, 1000);
    expect(chamadas).toHaveLength(1);
    expect(r.coube).toBe(true);
  });
  it("sem caber em nenhuma, devolve a menor tentativa e diz que não coube", async () => {
    const chamadas: number[] = [];
    const r = await escolherQualidade(async (q) => {
      chamadas.push(q);
      return 10_000_000;
    }, 1000);
    expect(r.coube).toBe(false);
    expect(r.qualidade).toBe(Math.min(...chamadas));
    expect(chamadas.length).toBeGreaterThan(3);
  });
  it("aceita um codificador síncrono", async () => {
    const r = await escolherQualidade((q) => q * 100, 90);
    expect(r.coube).toBe(true);
  });
});

describe("conferirArquivoOriginal", () => {
  it("aceita JPEG, PNG e WebP até 10 MB", () => {
    expect(MAX_BYTES_ORIGINAL).toBe(10 * 1024 * 1024);
    expect(conferirArquivoOriginal("image/jpeg", 3_000_000)).toEqual({ ok: true });
    expect(conferirArquivoOriginal("image/png", 1024)).toEqual({ ok: true });
    expect(conferirArquivoOriginal("image/webp", MAX_BYTES_ORIGINAL)).toEqual({ ok: true });
  });
  it("recusa arquivo maior que 10 MB com mensagem clara", () => {
    const r = conferirArquivoOriginal("image/jpeg", MAX_BYTES_ORIGINAL + 1);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.mensagem).toMatch(/10 MB/);
  });
  it("recusa SVG, PDF e tipo vazio", () => {
    for (const tipo of ["image/svg+xml", "application/pdf", ""]) {
      const r = conferirArquivoOriginal(tipo, 1000);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.mensagem).toMatch(/JPEG|PNG|WebP|imagem/i);
    }
  });
  it("recusa arquivo vazio", () => {
    expect(conferirArquivoOriginal("image/jpeg", 0).ok).toBe(false);
  });
});

// T069 (010): os limites das imagens dos estudos, a conferência do arquivo escolhido e as partes puras da redução com os
// alvos próprios dos estudos (foto de 200 KB, miniatura da capa de 40 KB), sem miniatura nas fotos de bloco.
import { describe, expect, it } from "vitest";
import {
  ALVO_BYTES_FOTO,
  ALVO_BYTES_MINIATURA_CAPA,
  conferirArquivoOriginal,
  MAX_BYTES_FOTO,
  MAX_BYTES_MINIATURA_CAPA,
  MAX_BYTES_ORIGINAL,
  MAX_BYTES_PREVIA_VIDEO,
  MAX_FOTOS_POR_ESTUDO,
} from "@/lib/estudos/imagem";
import { calcularDimensoes, escolherQualidade } from "@/lib/informativos/imagem";
import { MAX_FOTOS } from "@/lib/estudos/validacao";

describe("limites das imagens dos estudos", () => {
  it("batem com os tetos do banco e com o contrato", () => {
    expect(MAX_BYTES_FOTO).toBe(500 * 1024 + 0 * 1); // 500 KB = 512000 no banco (migração 03)
    expect(MAX_BYTES_FOTO).toBe(512000);
    expect(MAX_BYTES_MINIATURA_CAPA).toBe(61440); // 60 KB
    expect(MAX_BYTES_PREVIA_VIDEO).toBe(153600); // 150 KB
    expect(ALVO_BYTES_FOTO).toBe(200 * 1024);
    expect(ALVO_BYTES_MINIATURA_CAPA).toBe(40 * 1024);
    expect(MAX_BYTES_ORIGINAL).toBe(10 * 1024 * 1024);
    expect(MAX_FOTOS_POR_ESTUDO).toBe(20);
    expect(MAX_FOTOS_POR_ESTUDO).toBe(MAX_FOTOS);
  });
  it("os alvos ficam abaixo dos tetos, com folga", () => {
    expect(ALVO_BYTES_FOTO).toBeLessThan(MAX_BYTES_FOTO);
    expect(ALVO_BYTES_MINIATURA_CAPA).toBeLessThan(MAX_BYTES_MINIATURA_CAPA);
  });
});

describe("conferirArquivoOriginal (estudos)", () => {
  it("aceita JPEG, PNG e WebP", () => {
    for (const tipo of ["image/jpeg", "image/png", "image/webp"]) {
      expect(conferirArquivoOriginal(tipo, 1000), tipo).toEqual({ ok: true });
    }
  });
  it("recusa PDF, GIF, SVG e tipo vazio com a mensagem de formato", () => {
    for (const tipo of ["application/pdf", "image/gif", "image/svg+xml", "text/plain", ""]) {
      const r = conferirArquivoOriginal(tipo, 1000);
      expect(r.ok, tipo).toBe(false);
      expect(!r.ok && r.mensagem).toBe("Escolha uma imagem JPEG, PNG ou WebP.");
    }
  });
  it("recusa arquivo vazio e arquivo acima de 10 MB", () => {
    expect(conferirArquivoOriginal("image/jpeg", 0).ok).toBe(false);
    expect(conferirArquivoOriginal("image/jpeg", MAX_BYTES_ORIGINAL).ok).toBe(true);
    const grande = conferirArquivoOriginal("image/jpeg", MAX_BYTES_ORIGINAL + 1);
    expect(grande.ok).toBe(false);
    expect(!grande.ok && grande.mensagem).toContain("10 MB");
  });
});

describe("partes puras da redução, com os alvos dos estudos", () => {
  it("escolherQualidade para na primeira qualidade que cabe no alvo de 200 KB", async () => {
    // tamanho cai com a qualidade: 0.85 → 400 KB, 0.75 → 250 KB, 0.65 → 190 KB
    const tamanhos: Record<number, number> = { 0.85: 400_000, 0.75: 250_000, 0.65: 190_000 };
    const r = await escolherQualidade((q) => tamanhos[q] ?? 1, ALVO_BYTES_FOTO);
    expect(r).toEqual({ qualidade: 0.65, tamanho: 190_000, coube: true });
  });
  it("escolherQualidade devolve coube=false quando nem a menor qualidade cabe", async () => {
    const r = await escolherQualidade(() => 900_000, ALVO_BYTES_FOTO);
    expect(r.coube).toBe(false);
    expect(r.qualidade).toBe(0.25);
  });
  it("calcularDimensoes: foto de 4000×3000 vira 1280×960; a miniatura da capa, 320×240; nunca amplia", () => {
    expect(calcularDimensoes(4000, 3000, 1280)).toEqual({ largura: 1280, altura: 960 });
    expect(calcularDimensoes(4000, 3000, 320)).toEqual({ largura: 320, altura: 240 });
    expect(calcularDimensoes(800, 600, 1280)).toEqual({ largura: 800, altura: 600 });
  });
});

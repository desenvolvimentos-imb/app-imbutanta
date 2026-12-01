// T071: travas dos scripts locais: só o Supabase LOCAL e só arquivos conhecidos.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ErroDestino, caminhoDeSaida, destinoEhLocal, validarCaminhoEntrada, validarDestinoLocal } from "../../../scripts/louvor/destino-local";

describe("destino do Supabase", () => {
  it("aceita só 127.0.0.1 e localhost", () => {
    expect(destinoEhLocal("http://127.0.0.1:54321")).toBe(true);
    expect(destinoEhLocal("http://localhost:54321")).toBe(true);
    expect(destinoEhLocal("https://localhost")).toBe(true);
  });
  it("recusa qualquer outro host, inclusive os que PARECEM locais", () => {
    for (const url of [
      "https://abc.supabase.co", "http://localhost.evil.com", "http://127.0.0.1.nip.io", "http://evil.com/127.0.0.1",
      "http://user@evil.com", "http://localhost@evil.com", "http://192.168.0.10:54321", "http://[::1]:54321", "ftp://localhost", "", "nao-e-url",
    ]) expect(destinoEhLocal(url), url).toBe(false);
  });
  it("validarDestinoLocal levanta erro claro antes de qualquer chamada", () => {
    expect(() => validarDestinoLocal("https://abc.supabase.co")).toThrow(ErroDestino);
    expect(() => validarDestinoLocal(undefined)).toThrow(/LOCAL/);
    expect(validarDestinoLocal("http://127.0.0.1:54321")).toBe("http://127.0.0.1:54321");
  });
});

describe("caminhos de entrada e saída", () => {
  const raiz = mkdtempSync(path.join(tmpdir(), "louvor-"));
  mkdirSync(path.join(raiz, "dados-locais"), { recursive: true });
  mkdirSync(path.join(raiz, "scripts", "louvor"), { recursive: true });
  writeFileSync(path.join(raiz, "dados-locais", "2026-11.json"), "{}");
  writeFileSync(path.join(raiz, "scripts", "louvor", "exemplo-ficticio.json"), "{}");
  writeFileSync(path.join(raiz, "segredo.json"), "{}");
  symlinkSync(path.join(raiz, "segredo.json"), path.join(raiz, "dados-locais", "atalho.json"));

  it("aceita arquivos dentro de dados-locais/ e o exemplo fictício", () => {
    expect(validarCaminhoEntrada("dados-locais/2026-11.json", raiz)).toContain("2026-11.json");
    expect(validarCaminhoEntrada("scripts/louvor/exemplo-ficticio.json", raiz)).toContain("exemplo-ficticio.json");
  });
  it("recusa outros lugares, '..' e links simbólicos que escapam da pasta", () => {
    expect(() => validarCaminhoEntrada("segredo.json", raiz)).toThrow(ErroDestino);
    expect(() => validarCaminhoEntrada("dados-locais/../segredo.json", raiz)).toThrow(ErroDestino);
    expect(() => validarCaminhoEntrada("/etc/passwd", raiz)).toThrow(ErroDestino);
    expect(() => validarCaminhoEntrada("dados-locais/atalho.json", raiz)).toThrow(ErroDestino);
    expect(() => validarCaminhoEntrada("dados-locais", raiz)).toThrow(ErroDestino);
  });
  it("saída sempre dentro de dados-locais/saida/, com nome simples", () => {
    expect(caminhoDeSaida(raiz, "escalas.md")).toBe(path.join(raiz, "dados-locais", "saida", "escalas.md"));
    expect(() => caminhoDeSaida(raiz, "../escalas.md")).toThrow(ErroDestino);
    expect(() => caminhoDeSaida(raiz, "pasta/escalas.md")).toThrow(ErroDestino);
    expect(() => caminhoDeSaida(raiz, ".escondido")).toThrow(ErroDestino);
  });
});

describe("script de carga local", () => {
  it("recusa rodar contra endereço que não é o Supabase local, antes de qualquer chamada", () => {
    const resultado = spawnSync("npx", ["tsx", "scripts/louvor/carregar-local.ts", "scripts/louvor/exemplo-ficticio.json"], {
      cwd: path.resolve(__dirname, "../../.."), encoding: "utf8",
      env: { ...process.env, LOUVOR_API_URL: "https://abc.supabase.co", LOUVOR_SERVICE_KEY: "chave-falsa" },
    });
    expect(resultado.status).toBe(1);
    expect(resultado.stderr).toMatch(/Recusado: este script só funciona contra o Supabase LOCAL/);
  }, 60_000);
});

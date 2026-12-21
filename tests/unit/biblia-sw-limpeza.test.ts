// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CANAL_BIBLIA, escutarLimpeza, limparBibliaDoAparelho } from "@/lib/biblia/limpeza-local";

const sw = readFileSync("public/sw.js", "utf8");

describe("service worker (T015)", () => {
  it("preserva o Push e o clique na notificação", () => {
    expect(sw).toContain('addEventListener("push"');
    expect(sw).toContain('addEventListener("notificationclick"');
  });
  it("nunca guarda navegação, autenticação nem fora de /biblia/, /_next/static/ e /icons/", () => {
    expect(sw).toMatch(/req\.mode === "navigate"/);
    expect(sw).toMatch(/req\.method !== "GET"/);
    expect(sw).toMatch(/headers\.has\("authorization"\)/);
    expect(sw).toMatch(/url\.origin !== self\.location\.origin/);
    const caminhos = [...sw.matchAll(/pathname\.startsWith\("([^"]+)"\)/g)].map((m) => m[1]).sort();
    expect(caminhos).toEqual(["/_next/static/", "/biblia/", "/icons/"]);
    expect(sw).not.toMatch(/\/meus-dados|\/api\//);
  });
  it("offline (T044): só a tela NEUTRA é guardada; a navegação para /biblia nunca entra no cache, só é redirecionada a ela quando a rede falha", () => {
    expect(sw).toContain('const TELA_OFFLINE = "/biblia-offline"');
    // os únicos `put` de cache: a tela neutra e seus arquivos (prepararTelaOffline) e a regra antiga de arquivos públicos (resposta de req não-navegação)
    const puts = [...sw.matchAll(/\.put\(([^,]+),/g)].map((m) => m[1].trim());
    expect(puts.sort()).toEqual(["TELA_OFFLINE", "caminho", "req"].sort());
    expect(sw).toMatch(/pathname === "\/biblia"[\s\S]*fetch\(req\)\.catch[\s\S]*Response\.redirect/);
  });
  it("aceita pedido de limpeza dos caches da Bíblia", () => {
    expect(sw).toContain('"limpar-biblia"');
  });
});

describe("limpeza do aparelho", () => {
  it("sem IndexedDB não lança e ainda avisa as outras abas", async () => {
    const recebidas: unknown[] = [];
    const canal = new BroadcastChannel(CANAL_BIBLIA);
    canal.onmessage = (e) => recebidas.push(e.data);
    const r = await limparBibliaDoAparelho();
    await new Promise((ok) => setTimeout(ok, 20));
    canal.close();
    expect(r.ok).toBe(true);
    expect(recebidas).toEqual([{ tipo: "limpar" }]);
  });
  it("escutarLimpeza chama o callback uma vez por aviso e para ao cancelar", async () => {
    let n = 0;
    const parar = escutarLimpeza(() => (n += 1));
    await limparBibliaDoAparelho();
    await new Promise((ok) => setTimeout(ok, 20));
    expect(n).toBe(1);
    parar();
    await limparBibliaDoAparelho();
    await new Promise((ok) => setTimeout(ok, 20));
    expect(n).toBe(1);
  });
});

describe("proxy e pacotes públicos", () => {
  it("o matcher deixa passar /biblia/<pacote>/ mas protege a rota /biblia", () => {
    const src = readFileSync("src/proxy.ts", "utf8");
    const m = /matcher: \["([^"]+)"\]/.exec(src)![1];
    const re = new RegExp(`^${m}$`);
    expect(re.test("/biblia/pacote-ficticio/manifesto.json")).toBe(false);
    expect(re.test("/biblia")).toBe(true);
    expect(re.test("/meus-dados")).toBe(true);
  });
});

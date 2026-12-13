// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// A captura guarda o aviso de instalação do navegador e o `appinstalled`. Aqui o `window` é um EventTarget falso.
describe("captura do aviso de instalação", () => {
  let janela: EventTarget;
  beforeEach(() => {
    vi.resetModules();
    janela = new EventTarget();
    vi.stubGlobal("window", janela);
  });
  afterEach(() => vi.unstubAllGlobals());

  const alerta = (aceito: boolean) => Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt: vi.fn(async () => {}), userChoice: Promise.resolve({ outcome: aceito ? "accepted" : "dismissed" }) });

  it("sem aviso do navegador, não pode instalar com um toque", async () => {
    const c = await import("@/lib/instalacao/captura");
    c.iniciarCaptura();
    expect(c.lerCaptura()).toEqual({ podeInstalar: false, instaladoAgora: false });
    expect(await c.pedirInstalacao()).toBe("indisponivel");
  });

  it("guarda o aviso, bloqueia o mini-alerta e aceita ou recusa", async () => {
    const c = await import("@/lib/instalacao/captura");
    c.iniciarCaptura();
    c.iniciarCaptura(); // idempotente
    const e = alerta(false);
    janela.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
    expect(c.lerCaptura().podeInstalar).toBe(true);
    expect(await c.pedirInstalacao()).toBe("recusado");
    expect(c.lerCaptura().podeInstalar).toBe(false); // o aviso só serve uma vez

    janela.dispatchEvent(alerta(true));
    expect(await c.pedirInstalacao()).toBe("aceito");
  });

  it("appinstalled marca instalado agora e avisa quem assinou", async () => {
    const c = await import("@/lib/instalacao/captura");
    c.iniciarCaptura();
    const ouvinte = vi.fn();
    c.assinarCaptura(ouvinte);
    janela.dispatchEvent(new Event("appinstalled"));
    expect(c.lerCaptura()).toEqual({ podeInstalar: false, instaladoAgora: true });
    expect(ouvinte).toHaveBeenCalled();
  });
});

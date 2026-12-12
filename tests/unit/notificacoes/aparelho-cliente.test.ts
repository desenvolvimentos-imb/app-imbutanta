// Feature 015, T059: o que o navegador consegue fazer com notificações no aparelho, o nome do aparelho e a assinatura (isolada para poder ser trocada por falsa).
import { describe, expect, it } from "vitest";
import { assinar, cancelarAssinatura, chaveParaBytes, enderecoAtual, ehIos, nomeDoAparelho, situacaoDoAparelho, type AmbienteDoAparelho } from "@/lib/notificacoes/aparelho-cliente";

const base: AmbienteDoAparelho = { temServiceWorker: true, temPushManager: true, temNotification: true, ios: false, standalone: false, permissao: "default", assinado: false, estadoNoServidor: null };
const com = (extra: Partial<AmbienteDoAparelho>): AmbienteDoAparelho => ({ ...base, ...extra });

describe("situacaoDoAparelho", () => {
  it("sem service worker, sem PushManager ou sem Notification: sem suporte", () => {
    expect(situacaoDoAparelho(com({ temServiceWorker: false }))).toBe("sem_suporte");
    expect(situacaoDoAparelho(com({ temPushManager: false }))).toBe("sem_suporte");
    expect(situacaoDoAparelho(com({ temNotification: false }))).toBe("sem_suporte");
  });
  it("iPhone ou iPad fora do app instalado: explica a instalação (mesmo sem PushManager)", () => {
    expect(situacaoDoAparelho(com({ ios: true, standalone: false, temPushManager: false }))).toBe("ios_no_navegador");
    expect(situacaoDoAparelho(com({ ios: true, standalone: true }))).toBe("pronto");
  });
  it("pronto para ativar quando a permissão ainda não foi pedida", () => {
    expect(situacaoDoAparelho(base)).toBe("pronto");
    expect(situacaoDoAparelho(com({ permissao: "granted", assinado: false }))).toBe("pronto");
  });
  it("negado: a pessoa recusou o pedido (nunca ativou)", () => {
    expect(situacaoDoAparelho(com({ permissao: "denied" }))).toBe("negado");
  });
  it("desativado: o aparelho estava ativo e a permissão foi tirada nas configurações", () => {
    expect(situacaoDoAparelho(com({ permissao: "denied", estadoNoServidor: "ativo" }))).toBe("desativado");
    expect(situacaoDoAparelho(com({ permissao: "denied", estadoNoServidor: "desativado" }))).toBe("desativado");
  });
  it("ativo: permissão concedida e assinatura existente", () => {
    expect(situacaoDoAparelho(com({ permissao: "granted", assinado: true, estadoNoServidor: "ativo" }))).toBe("ativo");
  });
});

describe("ehIos", () => {
  it("reconhece iPhone, iPad e iPad que se apresenta como Mac", () => {
    expect(ehIos("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15", 5)).toBe(true);
    expect(ehIos("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15", 5)).toBe(true);
    expect(ehIos("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15", 5)).toBe(true);
  });
  it("Mac de verdade (sem toque) e outros sistemas não são iOS", () => {
    expect(ehIos("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15", 0)).toBe(false);
    expect(ehIos("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36", 0)).toBe(false);
  });
});

describe("nomeDoAparelho", () => {
  it("celular e tablet: aparelho e navegador", () => {
    expect(nomeDoAparelho("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1")).toBe("iPhone, Safari");
    expect(nomeDoAparelho("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1")).toBe("iPad, Safari");
    expect(nomeDoAparelho("Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36")).toBe("Android, Chrome");
    expect(nomeDoAparelho("Mozilla/5.0 (Android 14; Mobile; rv:121.0) Gecko/121.0 Firefox/121.0")).toBe("Android, Firefox");
  });
  it("computador: navegador no sistema", () => {
    expect(nomeDoAparelho("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36")).toBe("Chrome no Windows");
    expect(nomeDoAparelho("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36 Edg/120.0")).toBe("Edge no Windows");
    expect(nomeDoAparelho("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15")).toBe("Safari no Mac");
    expect(nomeDoAparelho("Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0")).toBe("Firefox no Linux");
  });
  it("desconhecido vira um nome padrão e nunca passa de 60 caracteres", () => {
    expect(nomeDoAparelho("")).toBe("Aparelho sem nome");
    expect(nomeDoAparelho("algo estranho")).toBe("Aparelho sem nome");
    expect(nomeDoAparelho("Mozilla/5.0 (Windows NT 10.0) Chrome/1 " + "x".repeat(200)).length).toBeLessThanOrEqual(60);
  });
});

describe("assinatura (isolada do restante)", () => {
  it("chaveParaBytes converte base64 de URL em bytes", () => {
    expect(Array.from(chaveParaBytes("AQID"))).toEqual([1, 2, 3]);
    expect(Array.from(chaveParaBytes("_-8"))).toEqual([255, 239]);
  });

  const falso = (assinatura: { endpoint: string; toJSON: () => unknown; unsubscribe: () => Promise<boolean> } | null) => {
    const chamadas: unknown[] = [];
    const registro = {
      pushManager: {
        getSubscription: async () => assinatura,
        subscribe: async (opcoes: unknown) => {
          chamadas.push(opcoes);
          return assinatura;
        },
      },
    };
    return { chamadas, servico: { ready: Promise.resolve(registro) } as unknown as ServiceWorkerContainer };
  };

  it("enderecoAtual devolve o endereço da assinatura, ou nulo", async () => {
    expect(await enderecoAtual(falso({ endpoint: "https://push.teste.local/x", toJSON: () => ({}), unsubscribe: async () => true }).servico)).toBe("https://push.teste.local/x");
    expect(await enderecoAtual(falso(null).servico)).toBeNull();
  });

  it("assinar pede a assinatura visível ao usuário com a chave pública e devolve endereço e chaves", async () => {
    const { servico, chamadas } = falso({
      endpoint: "https://push.teste.local/x",
      toJSON: () => ({ endpoint: "https://push.teste.local/x", keys: { p256dh: "P", auth: "A" } }),
      unsubscribe: async () => true,
    });
    const r = await assinar("AQID", servico);
    expect(r).toEqual({ endpoint: "https://push.teste.local/x", p256dh: "P", auth: "A" });
    expect((chamadas[0] as { userVisibleOnly: boolean }).userVisibleOnly).toBe(true);
  });

  it("assinar sem chaves na resposta falha com erro claro", async () => {
    const { servico } = falso({ endpoint: "https://push.teste.local/x", toJSON: () => ({ endpoint: "https://push.teste.local/x" }), unsubscribe: async () => true });
    await expect(assinar("AQID", servico)).rejects.toThrow();
  });

  it("cancelarAssinatura cancela quando há assinatura e não falha quando não há", async () => {
    let cancelou = false;
    await cancelarAssinatura(falso({ endpoint: "https://push.teste.local/x", toJSON: () => ({}), unsubscribe: async () => ((cancelou = true), true) }).servico);
    expect(cancelou).toBe(true);
    await expect(cancelarAssinatura(falso(null).servico)).resolves.toBeUndefined();
  });
});

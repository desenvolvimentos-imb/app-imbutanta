import { describe, expect, it } from "vitest";
import { detectarAparelho } from "@/lib/instalacao/detectar";

// Textos de navegador reais (resumidos). Quando um navegador muda o texto, só esta lista muda.
const UA = {
  iphoneSafari: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
  iphoneChrome: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/123.0.6312.52 Mobile/15E148 Safari/604.1",
  iphoneChromeAntigo: "Mozilla/5.0 (iPhone; CPU iPhone OS 15_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/110.0.5481.83 Mobile/15E148 Safari/604.1",
  iphoneFirefox: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/124.0 Mobile/15E148 Safari/605.1.15",
  iphoneEdge: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 EdgiOS/123.0.2420.65 Mobile/15E148 Safari/605.1.15",
  iphoneOpera: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) OPiOS/16.0.15 Mobile/15E148 Safari/9537.53",
  iphoneInstagram: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 320.0.0 (iPhone14,5; iOS 17_4)",
  iphoneWhatsapp: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
  ipad: "Mozilla/5.0 (iPad; CPU OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
  ipadComoMac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
  androidChrome: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.6312.99 Mobile Safari/537.36",
  androidTabletChrome: "Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.6312.99 Safari/537.36",
  androidSamsung: "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/24.0 Chrome/117.0.0.0 Mobile Safari/537.36",
  androidFirefox: "Mozilla/5.0 (Android 14; Mobile; rv:124.0) Gecko/124.0 Firefox/124.0",
  androidEdge: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.6312.99 Mobile Safari/537.36 EdgA/123.0.2420.65",
  androidOpera: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.6312.99 Mobile Safari/537.36 OPR/80.0.4244.78",
  androidFacebook: "Mozilla/5.0 (Linux; Android 14; Pixel 7 Build/UP1A) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/123.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/450.0.0.38.108;]",
  androidWebView: "Mozilla/5.0 (Linux; Android 14; Pixel 7 Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/123.0.0.0 Mobile Safari/537.36",
  androidDesconhecido: "Mozilla/5.0 (Linux; Android 14; X) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36",
  androidModoComputador: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
  windowsChrome: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
  macSafari: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
};

const d = (userAgent: string, maxTouchPoints = 5, emTelaCheia = false) => detectarAparelho({ userAgent, maxTouchPoints, emTelaCheia });

describe("detectarAparelho", () => {
  it.each([
    ["iphoneSafari", "celular", "ios", "safari"],
    ["iphoneChrome", "celular", "ios", "chrome"],
    ["iphoneFirefox", "celular", "ios", "firefox"],
    ["iphoneEdge", "celular", "ios", "edge"],
    ["ipad", "tablet", "ios", "safari"],
    ["androidChrome", "celular", "android", "chrome"],
    ["androidTabletChrome", "tablet", "android", "chrome"],
    ["androidSamsung", "celular", "android", "samsung"],
    ["androidFirefox", "celular", "android", "firefox"],
    ["androidEdge", "celular", "android", "edge"],
    ["androidOpera", "celular", "android", "opera"],
  ] as const)("%s", (nome, aparelho, sistema, navegador) => {
    const r = d(UA[nome]);
    expect(r).toMatchObject({ aparelho, sistema, navegador, seguro: true });
  });

  it("reconhece o iPad que se apresenta como Mac (tem toque), mas não um Mac de verdade", () => {
    expect(d(UA.ipadComoMac, 5)).toMatchObject({ aparelho: "tablet", sistema: "ios", navegador: "safari", versaoIos: 17.4, seguro: true });
    expect(d(UA.macSafari, 0)).toMatchObject({ aparelho: "computador", sistema: "outro" });
  });

  it("lê a versão do iOS", () => {
    expect(d(UA.iphoneSafari).versaoIos).toBe(17.4);
    expect(d(UA.iphoneChromeAntigo).versaoIos).toBe(15.7);
  });

  it.each(["iphoneInstagram", "iphoneWhatsapp", "androidFacebook", "androidWebView"] as const)("%s é navegador embutido", (nome) => {
    expect(d(UA[nome]).navegador).toBe("embutido");
  });

  it("na dúvida, não é seguro (guia geral e seletor)", () => {
    expect(d(UA.androidDesconhecido).seguro).toBe(false);
    expect(d(UA.iphoneOpera).seguro).toBe(false);
    const modo = d(UA.androidModoComputador, 5);
    expect(modo).toMatchObject({ sistema: "android", seguro: false });
  });

  it("computador: nada é oferecido", () => {
    expect(d(UA.windowsChrome, 0)).toMatchObject({ aparelho: "computador", sistema: "outro", navegador: "chrome" });
    expect(d(UA.androidModoComputador, 0).aparelho).toBe("computador");
  });

  it("guarda se está em tela cheia", () => {
    expect(d(UA.androidChrome, 5, true).emTelaCheia).toBe(true);
    expect(d(UA.androidChrome, 5, false).emTelaCheia).toBe(false);
  });
});

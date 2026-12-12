// Ajudas dos testes do guia de instalação (025): textos de navegador, tela cheia e aviso de instalação simulados. Dados fictícios.
import type { Page } from "@playwright/test";

export const UA = {
  iphoneSafari: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
  iphoneChromeAntigo: "Mozilla/5.0 (iPhone; CPU iPhone OS 15_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/110.0.5481.83 Mobile/15E148 Safari/604.1",
  iphoneInstagram: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 320.0.0 (iPhone14,5; iOS 17_4)",
  androidChrome: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.6312.99 Mobile Safari/537.36",
  androidSamsung: "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/24.0 Chrome/117.0.0.0 Mobile Safari/537.36",
  androidDesconhecido: "Mozilla/5.0 (Linux; Android 14; X) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36",
};

/** Faz o navegador responder que o app está aberto em tela cheia (como quando aberto pelo ícone). Chamar ANTES de abrir a página. */
export async function simularTelaCheia(page: Page) {
  await page.addInitScript(() => {
    const original = window.matchMedia.bind(window);
    window.matchMedia = (consulta: string) => {
      if (consulta.includes("display-mode: standalone")) {
        return { matches: true, media: consulta, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false } as MediaQueryList;
      }
      return original(consulta);
    };
  });
}

/** O Chrome avisa que dá para instalar com um toque. */
export async function dispararAlertaDeInstalacao(page: Page, aceito: boolean) {
  await page.evaluate((ok) => {
    const e = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
      prompt: async () => {},
      userChoice: Promise.resolve({ outcome: ok ? "accepted" : "dismissed" }),
    });
    window.dispatchEvent(e);
  }, aceito);
}

export const dispararInstalacaoConcluida = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));

/** Espera a tela se acomodar: o guia só aparece depois que o navegador assume. */
export const guiaPronto = (page: Page) => page.getByRole("heading", { level: 2 }).first().waitFor();

// Identifica o aparelho, o sistema e o navegador (feature 025, RF-001 a RF-004). PURO: recebe o texto do navegador e devolve o resultado; nada sai do aparelho
// além do par (sistema, navegador). Na dúvida devolve `seguro: false`, e a tela mostra o guia geral com o seletor "Não é o meu aparelho?".

export type Aparelho = "celular" | "tablet" | "computador";
export type Sistema = "android" | "ios" | "outro";
export type Navegador = "chrome" | "safari" | "samsung" | "firefox" | "edge" | "opera" | "embutido" | "outro";

export type EntradaDeDeteccao = { userAgent: string; maxTouchPoints: number; emTelaCheia: boolean };
export type Deteccao = {
  aparelho: Aparelho;
  sistema: Sistema;
  navegador: Navegador;
  /** Versão do iOS (16.4 vira 16.4), quando dá para ler. */
  versaoIos: number | null;
  seguro: boolean;
  emTelaCheia: boolean;
};

/** A partir do iOS 16.4, Chrome, Firefox e Edge no iPhone e no iPad também têm "Adicionar à Tela de Início". */
export const IOS_MINIMO_FORA_DO_SAFARI = 16.4;

// Navegadores embutidos em outros aplicativos: Facebook, Instagram, Line, WeChat, Twitter, Snapchat, TikTok e a WebView do Android (`; wv)`).
const EMBUTIDO = /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|Twitter|Snapchat|TikTok|musical_ly|; wv\)/;

function versaoDoIos(ua: string, comoMac: boolean): number | null {
  const m = comoMac ? ua.match(/Version\/(\d+)[._](\d+)?/) : ua.match(/OS (\d+)[_.](\d+)/);
  if (!m) return null;
  return Number(`${m[1]}.${m[2] ?? "0"}`);
}

function navegadorMovel(ua: string): Navegador {
  if (/SamsungBrowser/.test(ua)) return "samsung";
  if (/OPR\/|Opera/.test(ua)) return "opera";
  if (/EdgA|EdgiOS|Edg\//.test(ua)) return "edge";
  if (/Firefox\/|FxiOS/.test(ua)) return "firefox";
  if (/Chrome\/|CriOS/.test(ua)) return "chrome";
  return "outro";
}

export function detectarAparelho(entrada: EntradaDeDeteccao): Deteccao {
  const ua = entrada.userAgent ?? "";
  const toque = entrada.maxTouchPoints ?? 0;
  const base = { emTelaCheia: entrada.emTelaCheia };

  // iPhone, iPad e iPod; o iPad que se apresenta como Mac tem toque (RF-002).
  const iphone = /iPhone|iPod/.test(ua);
  const ipadComoMac = /Macintosh/.test(ua) && toque > 1;
  const ipad = /iPad/.test(ua) || ipadComoMac;
  if (iphone || ipad) {
    const aparelho: Aparelho = iphone ? "celular" : "tablet";
    const versaoIos = versaoDoIos(ua, ipadComoMac);
    if (EMBUTIDO.test(ua)) return { ...base, aparelho, sistema: "ios", navegador: "embutido", versaoIos, seguro: true };
    let navegador: Navegador;
    if (/CriOS/.test(ua)) navegador = "chrome";
    else if (/FxiOS/.test(ua)) navegador = "firefox";
    else if (/EdgiOS/.test(ua)) navegador = "edge";
    else if (/OPiOS|OPT\//.test(ua)) navegador = "outro";
    // Sem "Safari/" e sem marca de outro navegador: é a janela interna de outro aplicativo.
    else if (!/Safari\//.test(ua)) navegador = "embutido";
    else navegador = "safari";
    // Chrome, Firefox e Edge no iOS precisam da versão para saber se instalam; sem ela, não há segurança.
    const precisaVersao = navegador === "chrome" || navegador === "firefox" || navegador === "edge";
    const seguro = navegador !== "outro" && !(precisaVersao && versaoIos === null);
    return { ...base, aparelho, sistema: "ios", navegador, versaoIos, seguro };
  }

  if (/Android/.test(ua)) {
    const aparelho: Aparelho = /Mobile/.test(ua) ? "celular" : "tablet";
    const navegador: Navegador = EMBUTIDO.test(ua) ? "embutido" : navegadorMovel(ua);
    return { ...base, aparelho, sistema: "android", navegador, versaoIos: null, seguro: navegador !== "outro" };
  }

  // "Site para computador" no Android: texto de Linux com toque. Não dá para ter certeza, então o guia é o geral.
  if (/X11/.test(ua) && /Linux/.test(ua) && !/CrOS/.test(ua) && toque > 1) {
    return { ...base, aparelho: "tablet", sistema: "android", navegador: navegadorMovel(ua), versaoIos: null, seguro: false };
  }

  // Computador: nada é oferecido.
  return { ...base, aparelho: "computador", sistema: "outro", navegador: navegadorMovel(ua) === "outro" && /Safari\//.test(ua) ? "safari" : navegadorMovel(ua), versaoIos: null, seguro: true };
}

/** Lê o ambiente real do navegador; só no cliente. */
export function detectarNoNavegador(): Deteccao {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const emTelaCheia =
    nav.standalone === true ||
    ["standalone", "fullscreen", "minimal-ui"].some((modo) => window.matchMedia?.(`(display-mode: ${modo})`)?.matches === true);
  return detectarAparelho({ userAgent: nav.userAgent, maxTouchPoints: nav.maxTouchPoints ?? 0, emTelaCheia });
}

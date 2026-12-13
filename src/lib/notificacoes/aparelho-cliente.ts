// O que o NAVEGADOR consegue fazer com notificações no aparelho (feature 015, RF-029 a RF-034). Sem React e sem acesso direto a `navigator` nas funções de decisão:
// a assinatura (endereço atual, assinar, cancelar) está isolada para os testes trocarem por falsas.
// SÓ CLIENTE para `ambienteAtual`; o restante roda em qualquer lugar.

export type SituacaoDoAparelho = "sem_suporte" | "ios_no_navegador" | "pronto" | "negado" | "ativo" | "desativado";

export type AmbienteDoAparelho = {
  temServiceWorker: boolean;
  temPushManager: boolean;
  temNotification: boolean;
  /** iPhone ou iPad (inclusive iPad que se apresenta como Mac). */
  ios: boolean;
  /** App instalado na tela inicial (modo "standalone"). */
  standalone: boolean;
  permissao: "granted" | "denied" | "default" | null;
  /** Este navegador já tem uma assinatura de envio. */
  assinado: boolean;
  /** Como o servidor conhece este aparelho; nulo se ainda não se sabe ou não existe. */
  estadoNoServidor: "ativo" | "desativado" | "inexistente" | null;
};

export function situacaoDoAparelho(a: AmbienteDoAparelho): SituacaoDoAparelho {
  // Em iPhone e iPad fora do app instalado o navegador nem oferece o envio: a tela ensina a instalar (RF-030).
  if (a.ios && !a.standalone) return "ios_no_navegador";
  if (!a.temServiceWorker || !a.temPushManager || !a.temNotification) return "sem_suporte";
  if (a.permissao === "denied") return a.estadoNoServidor === "ativo" || a.estadoNoServidor === "desativado" ? "desativado" : "negado";
  if (a.permissao === "granted" && a.assinado) return "ativo";
  return "pronto";
}

/** iPhone, iPad, ou iPad que se apresenta como Mac (tem toque). */
export function ehIos(userAgent: string, maxTouchPoints: number): boolean {
  if (/iPhone|iPad|iPod/.test(userAgent)) return true;
  return /Macintosh/.test(userAgent) && maxTouchPoints > 1;
}

/** "iPhone, Safari", "Android, Chrome" ou "Chrome no Windows". Montado aqui, no navegador, e limitado a 60 caracteres. */
export function nomeDoAparelho(userAgent: string): string {
  const ua = userAgent ?? "";
  const navegador = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /Firefox\/|FxiOS/.test(ua) ? "Firefox" : /Chrome\/|CriOS/.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : null;
  const movel = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : null;
  const sistema = /Windows/.test(ua) ? "Windows" : /Macintosh|Mac OS X/.test(ua) ? "Mac" : /CrOS/.test(ua) ? "ChromeOS" : /Linux|X11/.test(ua) ? "Linux" : null;
  let nome: string | null = null;
  if (movel) nome = navegador ? `${movel}, ${navegador}` : movel;
  else if (navegador && sistema) nome = `${navegador} no ${sistema}`;
  return (nome ?? "Aparelho sem nome").slice(0, 60);
}

/** Chave pública (base64 de URL) em bytes, como o navegador pede ao assinar. */
export function chaveParaBytes(chave: string): Uint8Array<ArrayBuffer> {
  const preenchida = chave + "=".repeat((4 - (chave.length % 4)) % 4);
  const base64 = preenchida.replace(/-/g, "+").replace(/_/g, "/");
  const texto = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(texto.length));
  for (let i = 0; i < texto.length; i += 1) bytes[i] = texto.charCodeAt(i);
  return bytes;
}

export type DadosDaAssinatura = { endpoint: string; p256dh: string; auth: string };

/** Endereço de envio da assinatura atual deste navegador, ou nulo. */
export async function enderecoAtual(servico: ServiceWorkerContainer = navigator.serviceWorker): Promise<string | null> {
  const registro = await servico.ready;
  const assinatura = await registro.pushManager.getSubscription();
  return assinatura?.endpoint ?? null;
}

/** Cria a assinatura (só depois de a pessoa autorizar). */
export async function assinar(chavePublica: string, servico: ServiceWorkerContainer = navigator.serviceWorker): Promise<DadosDaAssinatura> {
  const registro = await servico.ready;
  const assinatura = await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveParaBytes(chavePublica) });
  const json = assinatura.toJSON() as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) throw new Error("assinatura_incompleta");
  return { endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth };
}

/** Cancela a assinatura local (não falha se não houver). */
export async function cancelarAssinatura(servico: ServiceWorkerContainer = navigator.serviceWorker): Promise<void> {
  const registro = await servico.ready;
  const assinatura = await registro.pushManager.getSubscription();
  if (assinatura) await assinatura.unsubscribe();
}

/** Endereço de envio deste navegador, ou nulo; nunca falha nem espera mais de 1,5 s (`serviceWorker.ready` nunca responde se não há service worker). */
export async function enderecoDoAparelhoSemFalhar(): Promise<string | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) return null;
  try {
    // Sem service worker registrado não há endereço: responde já, sem esperar o limite (a saída da conta não pode demorar à toa).
    if (!(await navigator.serviceWorker.getRegistration())) return null;
    return await Promise.race([enderecoAtual(), new Promise<null>((resolver) => setTimeout(() => resolver(null), 1500))]);
  } catch {
    return null;
  }
}

/** Cancela a assinatura local sem nunca falhar nem esperar além de um instante (usada ao sair da conta, que não pode ser atrapalhada). */
export function cancelarAssinaturaSemFalhar(): void {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) return;
  cancelarAssinatura().catch(() => undefined);
}

/** Lê o ambiente do navegador (só no cliente). */
export async function ambienteAtual(estadoNoServidor: AmbienteDoAparelho["estadoNoServidor"]): Promise<AmbienteDoAparelho> {
  const temServiceWorker = "serviceWorker" in navigator;
  const temPushManager = "PushManager" in window;
  const temNotification = "Notification" in window;
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches === true || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  let assinado = false;
  if (temServiceWorker && temPushManager) {
    try {
      assinado = (await enderecoAtual()) !== null;
    } catch {
      assinado = false;
    }
  }
  return {
    temServiceWorker,
    temPushManager,
    temNotification,
    ios: ehIos(navigator.userAgent, navigator.maxTouchPoints ?? 0),
    standalone,
    permissao: temNotification ? Notification.permission : null,
    assinado,
    estadoNoServidor,
  };
}

// O aviso de instalação do navegador (feature 025, RF-012 e RF-021). O Chrome e os navegadores parecidos avisam UMA vez, cedo (`beforeinstallprompt`), e também
// avisam quando a instalação termina (`appinstalled`). Este módulo guarda os dois desde o primeiro desenho do app, para o guia usar quando abrir.
// SÓ CLIENTE. Sem o aviso, o guia mostra apenas os passos manuais.

type AlertaDeInstalacao = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
export type SituacaoDaCaptura = { podeInstalar: boolean; instaladoAgora: boolean };

const SEM_CAPTURA: SituacaoDaCaptura = { podeInstalar: false, instaladoAgora: false };
let alerta: AlertaDeInstalacao | null = null;
let situacao: SituacaoDaCaptura = SEM_CAPTURA;
let ativa = false;
const ouvintes = new Set<() => void>();

function mudar(nova: SituacaoDaCaptura) {
  situacao = nova;
  ouvintes.forEach((f) => f());
}

export function iniciarCaptura(): void {
  if (ativa || typeof window === "undefined") return;
  ativa = true;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // o convite é do guia, não do mini-alerta do navegador
    alerta = e as AlertaDeInstalacao;
    mudar({ ...situacao, podeInstalar: true });
  });
  window.addEventListener("appinstalled", () => {
    alerta = null;
    mudar({ podeInstalar: false, instaladoAgora: true });
  });
}

export const lerCaptura = (): SituacaoDaCaptura => situacao;
export const lerCapturaNoServidor = (): SituacaoDaCaptura => SEM_CAPTURA;
export function assinarCaptura(f: () => void): () => void {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

/** Abre a janela própria do sistema. O aviso só serve uma vez. */
export async function pedirInstalacao(): Promise<"aceito" | "recusado" | "indisponivel"> {
  const atual = alerta;
  if (!atual) return "indisponivel";
  alerta = null;
  mudar({ ...situacao, podeInstalar: false });
  try {
    await atual.prompt();
    const { outcome } = await atual.userChoice;
    return outcome === "accepted" ? "aceito" : "recusado";
  } catch {
    return "indisponivel";
  }
}

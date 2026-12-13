// O que o aparelho lembra sobre o convite (feature 025, RF-029). Só no `localStorage`: nada disso vai ao servidor nem é dado pessoal.
// Sem armazenamento (modo privado, bloqueado), o app segue funcionando: só não lembra, e o convite pode reaparecer.

export const CHAVE_ESTADO = "imbutanta:instalacao:v1";
export const EVENTO_ESTADO = "imbutanta:instalacao-mudou";

export type EstadoInstalacao = {
  dispensadoEm: string | null;
  naoQuero: boolean;
  instalado: boolean;
  confirmacaoVista: boolean;
  confirmacaoEnviada: boolean;
};

export const ESTADO_VAZIO: EstadoInstalacao = { dispensadoEm: null, naoQuero: false, instalado: false, confirmacaoVista: false, confirmacaoEnviada: false };

type Leitura = Pick<Storage, "getItem">;
type Escrita = Pick<Storage, "getItem" | "setItem">;

/** Lê o estado; qualquer valor ausente, estragado ou do tipo errado vira o valor vazio daquele campo. */
export function lerEstado(armazem: Leitura | null | undefined): EstadoInstalacao {
  let bruto: string | null = null;
  try {
    bruto = armazem?.getItem(CHAVE_ESTADO) ?? null;
  } catch {
    return { ...ESTADO_VAZIO };
  }
  return interpretarEstado(bruto);
}

export function interpretarEstado(bruto: string | null): EstadoInstalacao {
  if (!bruto) return { ...ESTADO_VAZIO };
  try {
    const v = JSON.parse(bruto) as Record<string, unknown>;
    if (typeof v !== "object" || v === null) return { ...ESTADO_VAZIO };
    return {
      dispensadoEm: typeof v.dispensadoEm === "string" ? v.dispensadoEm : null,
      naoQuero: v.naoQuero === true,
      instalado: v.instalado === true,
      confirmacaoVista: v.confirmacaoVista === true,
      confirmacaoEnviada: v.confirmacaoEnviada === true,
    };
  } catch {
    return { ...ESTADO_VAZIO };
  }
}

/** Junta a mudança ao que já estava guardado. Falha de gravação nunca aparece à pessoa. */
export function gravarEstado(mudanca: Partial<EstadoInstalacao>, armazem: Escrita | null | undefined): EstadoInstalacao {
  const novo = { ...lerEstado(armazem), ...mudanca };
  try {
    armazem?.setItem(CHAVE_ESTADO, JSON.stringify(novo));
  } catch {
    /* sem armazenamento: o app funciona, só não lembra */
  }
  return novo;
}

// ---- Cliente (React `useSyncExternalStore`) ------------------------------------------------------------------------------------------------------
export function armazemLocal(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function lerBrutoLocal(): string | null {
  try {
    return armazemLocal()?.getItem(CHAVE_ESTADO) ?? null;
  } catch {
    return null;
  }
}

export function inscreverEstado(alerta: () => void): () => void {
  window.addEventListener("storage", alerta);
  window.addEventListener(EVENTO_ESTADO, alerta);
  return () => {
    window.removeEventListener("storage", alerta);
    window.removeEventListener(EVENTO_ESTADO, alerta);
  };
}

/** Grava no aparelho e avisa as outras partes da tela (o evento `storage` só chega às outras abas). */
export function gravarEstadoLocal(mudanca: Partial<EstadoInstalacao>): EstadoInstalacao {
  const novo = gravarEstado(mudanca, armazemLocal());
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENTO_ESTADO));
  return novo;
}

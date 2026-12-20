// LIMPEZA DO APARELHO (feature 030, T015, "Protocolo cliente"): na saída da conta, na troca de conta ou na retirada do aceite, o banco
// pessoal da Bíblia (estado, fila, dono) é apagado e as outras abas são avisadas por `BroadcastChannel`. O corpus público não é pessoal
// e fica. Só navegador; nunca lança (a saída da conta não pode travar), e o resultado diz se algo ficou para trás.
import { abrirPessoal, limparPessoal } from "./armazenamento";

export const CANAL_BIBLIA = "imbutanta-biblia";
export type MensagemDoCanal = { tipo: "limpar" };

export async function limparBibliaDoAparelho(): Promise<{ ok: boolean }> {
  let ok = true;
  try {
    if (typeof indexedDB !== "undefined") {
      const banco = await abrirPessoal();
      const r = await limparPessoal(banco);
      ok = r.ok;
    }
  } catch {
    ok = false;
  }
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const canal = new BroadcastChannel(CANAL_BIBLIA);
      canal.postMessage({ tipo: "limpar" } satisfies MensagemDoCanal);
      canal.close();
    }
  } catch {
    /* sem canal: cada aba confere a geração ao voltar a ter foco */
  }
  return { ok };
}

/** Outras abas: ao receber "limpar", invalidam a memória e o banco privado. Devolve a função que para de escutar. */
export function escutarLimpeza(aoLimpar: () => void): () => void {
  if (typeof BroadcastChannel === "undefined") return () => undefined;
  const canal = new BroadcastChannel(CANAL_BIBLIA);
  canal.onmessage = (e: MessageEvent<MensagemDoCanal>) => {
    if (e.data?.tipo === "limpar") aoLimpar();
  };
  return () => canal.close();
}

// Só servidor (importa o cliente do servidor; não importar de componente cliente): lê o aceite da pessoa logada pela RPC `biblia_ler_consentimento` (T065) e aplica a guarda fail-closed de configuracao.ts.
import { lerAceite, type EstadoDoAceite } from "./configuracao";
import { criarClienteServidor } from "@/lib/supabase/server";

export const lerAceiteDoServidor = (): Promise<EstadoDoAceite> =>
  lerAceite(async () => {
    const supabase = await criarClienteServidor();
    return supabase.rpc("biblia_ler_consentimento");
  });

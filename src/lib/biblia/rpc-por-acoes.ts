// Adaptador cliente: `Rpc` de sincronizacao.ts sobre as ações de servidor (o navegador não fala com o banco).
import { aplicarOperacoesDaBiblia, lerEstadoDaBiblia } from "@/app/actions/biblia-sincronizacao";
import type { Rpc } from "./sincronizacao";

export const rpcPorAcoes: Rpc = {
  lerEstado: (geracao, desde, cursor) => lerEstadoDaBiblia(geracao, desde, cursor).catch(() => ({ data: null, error: { message: "rede" } })),
  aplicarOperacoes: (geracao, operacoes) => aplicarOperacoesDaBiblia(geracao, operacoes).catch(() => ({ data: null, error: { message: "rede" } })),
};

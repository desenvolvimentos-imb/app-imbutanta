// Os totais de instalação para o cartão de Relatórios (feature 025, RF-024). SÓ SERVIDOR; só o administrador consegue (o banco recusa os demais).
import { criarClienteServidor } from "@/lib/supabase/server";
import type { EventoContador, NavegadorContador, SistemaContador } from "./eventos";

export type LinhaDeInstalacao = { sistema: SistemaContador; navegador: NavegadorContador; evento: EventoContador; total: number };
export type TotaisDeInstalacao = {
  guiasVistos: number;
  instalacoes: number;
  linhas: LinhaDeInstalacao[];
};

export function somarTotais(linhas: LinhaDeInstalacao[]): TotaisDeInstalacao {
  const soma = (evento: EventoContador) => linhas.filter((l) => l.evento === evento).reduce((t, l) => t + l.total, 0);
  return { guiasVistos: soma("guia_visto"), instalacoes: soma("instalacao_confirmada"), linhas };
}

export async function lerTotaisDeInstalacao(): Promise<TotaisDeInstalacao> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("relatorio_instalacao_app");
  if (error) throw new Error("falha_instalacao");
  return somarTotais((data ?? []) as LinhaDeInstalacao[]);
}

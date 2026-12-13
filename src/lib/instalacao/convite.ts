// Quando mostrar o cartão "Instale o app no seu aparelho" (feature 025, RF-005 a RF-007). Puro: sem relógio nem rede.
import { DIAS_ATE_O_CONVITE_VOLTAR } from "@/lib/notificacoes/convite";
import type { Aparelho } from "./detectar";
import type { EstadoInstalacao } from "./estado";

export { DIAS_ATE_O_CONVITE_VOLTAR };

export function devoMostrarConvite(entrada: { aparelho: Aparelho; emTelaCheia: boolean; estado: EstadoInstalacao }, agora: Date): boolean {
  const { aparelho, emTelaCheia, estado } = entrada;
  if (aparelho === "computador" || emTelaCheia) return false;
  if (estado.instalado || estado.naoQuero) return false;
  if (estado.dispensadoEm === null) return true;
  const quando = new Date(estado.dispensadoEm).getTime();
  // Data ilegível ou no futuro: na dúvida, não incomoda a pessoa.
  if (Number.isNaN(quando) || quando > agora.getTime()) return false;
  return agora.getTime() - quando >= DIAS_ATE_O_CONVITE_VOLTAR * 86_400_000;
}

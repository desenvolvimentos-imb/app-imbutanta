// Textos e regra de atualização do sino de notificações (RF-008). Puro: sem relógio nem rede, para testar sem mocks.

/** Intervalo mínimo entre duas atualizações da contagem quando a pessoa volta ao app (o app não consulta o servidor continuamente, RF-014). */
export const INTERVALO_MINIMO_MS = 30_000;

/** Texto lido por leitor de tela. Mantém o número exato; `null` = a contagem falhou (o sino continua, sem número). */
export function rotuloDoSino(naoLidos: number | null): string {
  if (naoLidos === null) return "Notificações";
  if (naoLidos <= 0) return "Notificações, nenhuma não lida";
  return naoLidos === 1 ? "Notificações, 1 não lida" : `Notificações, ${naoLidos} não lidas`;
}

/** O que aparece no selo do sino: o número até 9, "9+" acima e nada quando não há notificações (ou a contagem falhou). */
export function textoDoSino(naoLidos: number | null): string {
  if (naoLidos === null || naoLidos <= 0) return "";
  return naoLidos > 9 ? "9+" : String(naoLidos);
}

/** Devo pedir a contagem de novo? Sim na primeira vez e depois de 30 s; se o relógio voltou no tempo, também (não pode travar). */
export function devoAtualizar(ultimaEm: number | null, agora: number): boolean {
  if (ultimaEm === null) return true;
  const passou = agora - ultimaEm;
  return passou < 0 || passou >= INTERVALO_MINIMO_MS;
}

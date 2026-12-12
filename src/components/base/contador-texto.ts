// Textos do contador (bolinha de pendências e de notificações novas). Fica fora do componente para ser testado sem navegador.

/** O que se vê dentro da bolinha: o número até 99 e "99+" acima disso, para não estourar o espaço. */
export function textoDoContador(quantidade: number): string {
  return quantidade > 99 ? "99+" : String(quantidade);
}

/** O que o leitor de tela lê: o número exato até 99; acima disso, "mais de 99", que é verdadeiro sem precisar do total. */
export function textoParaLeitor(quantidade: number, singular: string, plural: string): string {
  if (quantidade > 99) return `mais de 99 ${plural}`;
  return `${quantidade} ${quantidade === 1 ? singular : plural}`;
}

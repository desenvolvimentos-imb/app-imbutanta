// Indicador giratório pequeno (funcionalidade 023): "enviando" ao lado do texto de um botão. É só forma e cor do texto atual
// (`currentColor`), decorativo (`aria-hidden`): quem anuncia o estado é o texto do botão. Com "reduzir movimento" fica parado.
export function Girando({ tamanho = 16, className = "" }: { tamanho?: number; className?: string }) {
  return <span aria-hidden="true" className={`girando ${className}`.trim()} style={{ width: tamanho, height: tamanho }} />;
}

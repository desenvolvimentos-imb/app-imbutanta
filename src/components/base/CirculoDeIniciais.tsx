// Círculo com as iniciais: o "rosto" de uma pessoa (tom `marca`, texto branco) ou o selo de um ministério (tom `logo`: fundo na cor da logo
// e texto escuro, só decoração). É puramente visual (`aria-hidden`): o nome da pessoa ou do ministério sempre vem escrito ao lado,
// então o círculo nunca é o único jeito de saber quem é.

/** "Marina Souza" vira "MS"; nome de uma palavra só vira a inicial dela ("Pessoa" → "P"); "Pessoa 12" vira "P1". */
export function iniciaisDePessoa(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  const primeira = partes[0][0];
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : "";
  return (primeira + ultima).toUpperCase();
}

/** "Louvor" vira "LO"; "Escola Bíblica" vira "EB" (duas palavras: a inicial de cada uma). */
export function iniciaisDeMinisterio(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[1][0]).toUpperCase();
}

const TONS = {
  marca: "bg-marca text-na-marca",
  logo: "bg-marca-logo text-texto-sobre-logo",
} as const;

const TAMANHOS = {
  44: "size-11 text-[15px]",
  52: "size-13 text-lg",
  56: "size-14 text-lg",
} as const;

export function CirculoDeIniciais({ texto, tom = "marca", tamanho = 52, className = "" }: { texto: string; tom?: keyof typeof TONS; tamanho?: keyof typeof TAMANHOS; className?: string }) {
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full font-extrabold ${TONS[tom]} ${TAMANHOS[tamanho]} ${className}`.trim()}>
      {texto}
    </span>
  );
}

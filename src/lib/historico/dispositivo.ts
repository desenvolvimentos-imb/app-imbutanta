// Categoria do aparelho para o histórico de atividades (029, RF-005): só "celular", "computador" ou "desconhecido". O texto completo do navegador NUNCA é guardado:
// ele é lido aqui, vira uma categoria e é descartado.
export type CategoriaDeAparelho = "celular" | "computador" | "desconhecido";

export function categoriaDoAparelho(userAgent: string | null | undefined): CategoriaDeAparelho {
  const texto = (userAgent ?? "").trim();
  if (!texto) return "desconhecido";
  if (/mobi|android|iphone|ipod|windows phone/i.test(texto)) return "celular";
  if (/ipad|tablet/i.test(texto)) return "celular";
  if (/windows|macintosh|mac os|linux|cros|x11/i.test(texto)) return "computador";
  return "desconhecido";
}

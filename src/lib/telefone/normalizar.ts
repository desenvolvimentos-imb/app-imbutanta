// Normaliza o que a pessoa digita ou COLA. Puro e leve (cliente e servidor). Letras NÃO são apagadas aqui: a validação as recusa com mensagem
// clara em vez de "consertar" em silêncio um número que não é número.
import { dddExiste } from "./ddds-br";

/**
 * Modo brasileiro: tira pontuação e o prefixo do país (+55, 0055 ou 55) quando sobra um número com DDD.
 * "55 98765-4321" continua com o 55, porque 55 é um DDD (RS) e o número só tem 11 dígitos.
 */
export function normalizarBr(entrada: string): string {
  let texto = entrada.trim();
  if (!texto) return "";
  const temMais = texto.startsWith("+");
  texto = texto.replace(/[\s().\-]/g, "");
  if (texto.startsWith("+")) texto = texto.slice(1);
  // "00" só é prefixo internacional quando vem seguido do 55 (um DDD "00" não existe, e a validação precisa recusá-lo com a mensagem de DDD).
  if (texto.startsWith("0055")) texto = texto.slice(2);
  const so = /^\d+$/.test(texto);
  const prefixado = temMais || entrada.trim().replace(/\D/g, "").startsWith("0055");
  if (so && texto.startsWith("55")) {
    const resto = texto.slice(2);
    const comDdd = dddExiste(resto.slice(0, 2));
    // Com "+" ou "00" é prefixo do país. Sem eles, só é prefixo se sobra um número de 10 ou 11 dígitos com DDD válido.
    if (comDdd && (prefixado || texto.length > 11) && (resto.length === 10 || resto.length === 11)) return resto;
  }
  return texto;
}

export const paraE164Br = (digitosNacionais: string): string => `+55${digitosNacionais}`;

/**
 * Modo outro país: o campo é o número NACIONAL. Se a pessoa colou com o código do país (+351 ou 00351), ele é removido; se o código é de outro
 * país, `paisDiferente` avisa (a tela recusa com a mensagem de país, sem trocar o país sozinha).
 */
export function normalizarInternacional(entrada: string, ddi: string): { nacional: string; paisDiferente: boolean } {
  const bruto = entrada.trim();
  const limpo = bruto.replace(/[\s().\-]/g, "");
  const comMais = limpo.startsWith("+");
  const comZeros = limpo.startsWith("00");
  const digitos = limpo.replace(/^\+/, "").replace(/^00/, "");
  if (!/^\d+$/.test(digitos)) return { nacional: digitos, paisDiferente: false };
  if (comMais || comZeros) {
    if (digitos.startsWith(ddi)) return { nacional: digitos.slice(ddi.length), paisDiferente: false };
    return { nacional: digitos, paisDiferente: true };
  }
  return { nacional: digitos, paisDiferente: false };
}

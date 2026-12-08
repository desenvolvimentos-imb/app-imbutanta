// Como o telefone aparece na tela: Brasil como (11) 95673-2628; demais países no formato internacional. SÓ SERVIDOR (usa a biblioteca).
import { parsePhoneNumberFromString } from "libphonenumber-js/max";
import { aplicarMascaraBr } from "./mascara-br";

export function formatarTelefone(e164: string | null | undefined, pais: string | null | undefined): string | null {
  if (!e164) return null;
  if (pais === "BR" && /^\+55\d{10,11}$/.test(e164)) return aplicarMascaraBr(e164.slice(3));
  const p = parsePhoneNumberFromString(e164);
  return p ? p.formatInternational() : e164;
}

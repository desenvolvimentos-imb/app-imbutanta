// Validação do telefone no SERVIDOR (ADR 0022). Usa a biblioteca `libphonenumber-js`, que NUNCA pode ir para o navegador (milhões de bytes de
// metadados): importe este arquivo só de ações do servidor e de componentes de servidor. O banco valida de novo (`validar_telefone`), então o
// acesso direto à API também é barrado.
import { getCountries, getCountryCallingCode, getExampleNumber, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/max";
import exemplosCelular from "libphonenumber-js/examples.mobile.json";
import { dddExiste } from "./ddds-br";
import { mensagemTelefone, type MotivoTelefone } from "./mensagens";
import { normalizarBr, normalizarInternacional, paraE164Br } from "./normalizar";
import { nomeDoPais } from "./paises";

export type EntradaTelefone = { modo: "br" | "internacional"; numero: string; pais?: string };
export type ResultadoTelefone =
  | { ok: true; e164: string; pais: string }
  | { ok: false; motivo: MotivoTelefone; campo: "telefone" | "pais"; mensagem: string };

const recusa = (motivo: MotivoTelefone, campo: "telefone" | "pais", ctx: Parameters<typeof mensagemTelefone>[1]): ResultadoTelefone => ({
  ok: false,
  motivo,
  campo,
  mensagem: mensagemTelefone(motivo, ctx),
});

function validarBr(numero: string): ResultadoTelefone {
  const ctx = { modo: "br" as const };
  const d = normalizarBr(numero);
  if (!d) return recusa("vazio", "telefone", ctx);
  if (!/^\d+$/.test(d)) return recusa("formato", "telefone", ctx);
  if (d.length < 2 || !dddExiste(d.slice(0, 2))) return recusa(d.length < 2 ? "tamanho" : "ddd", "telefone", ctx);
  if (/^(\d)\1+$/.test(d)) return recusa("repetido", "telefone", ctx);
  if (d.length === 10) return recusa(/[2-5]/.test(d[2]) ? "fixo" : "tamanho", "telefone", ctx);
  if (d.length !== 11) return recusa("tamanho", "telefone", ctx);
  if (d[2] !== "9") return recusa("fixo", "telefone", ctx);
  if (/^(\d)\1+$/.test(d.slice(2))) return recusa("repetido", "telefone", ctx);
  return { ok: true, e164: paraE164Br(d), pais: "BR" };
}

function exemploDoPais(pais: CountryCode): string | undefined {
  return getExampleNumber(pais, exemplosCelular)?.formatInternational();
}

function validarInternacional(numero: string, pais: string | undefined): ResultadoTelefone {
  if (!pais || !(getCountries() as string[]).includes(pais)) return recusa("pais", "pais", { modo: "internacional" });
  const iso = pais as CountryCode;
  const ctx = { modo: "internacional" as const, paisNome: nomeDoPais(iso), exemplo: exemploDoPais(iso) };
  const ddi = getCountryCallingCode(iso);
  if (!numero.trim()) return recusa("vazio", "telefone", ctx);

  const { nacional, paisDiferente } = normalizarInternacional(numero, ddi);
  if (paisDiferente) return recusa("pais", "pais", ctx);
  if (!/^\d+$/.test(nacional)) return recusa("formato", "telefone", ctx);

  // Se a pessoa digitou o código do país de novo (sem + nem 00) e só assim o número vale, aceita sem o código repetido.
  const tentativas = nacional.startsWith(ddi) ? [nacional, nacional.slice(ddi.length)] : [nacional];
  let ultimo: ResultadoTelefone | null = null;
  for (const nac of tentativas) {
    const p = parsePhoneNumberFromString(`+${ddi}${nac}`);
    if (!p) { ultimo = recusa("numero", "telefone", ctx); continue; }
    if (!p.isPossible()) { ultimo = recusa("numero", "telefone", ctx); continue; }
    if (!p.isValid()) { ultimo = recusa("codigo_local", "telefone", ctx); continue; }
    const tipo = p.getType();
    if (tipo === "FIXED_LINE") { ultimo = recusa("fixo", "telefone", ctx); continue; }
    if (tipo === undefined) { ultimo = recusa("numero", "telefone", ctx); continue; }
    return { ok: true, e164: `+${ddi}${nac}`, pais: iso };
  }
  return ultimo ?? recusa("numero", "telefone", ctx);
}

export function validarTelefone(entrada: EntradaTelefone): ResultadoTelefone {
  return entrada.modo === "br" ? validarBr(entrada.numero) : validarInternacional(entrada.numero, entrada.pais);
}

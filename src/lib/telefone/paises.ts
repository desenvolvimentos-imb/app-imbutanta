// Lista de países para o campo "País do número". SÓ SERVIDOR (usa `libphonenumber-js`): a tela recebe a lista pronta como dados simples.
// Nomes em português por `Intl.DisplayNames` (embutido no Node e nos navegadores; sem dependência nova).
import { getCountries, getCountryCallingCode, getExampleNumber, type CountryCode } from "libphonenumber-js/max";
import exemplosCelular from "libphonenumber-js/examples.mobile.json";

import type { PaisTelefone } from "./tipos";

export type { PaisTelefone };

const nomes = new Intl.DisplayNames(["pt-BR"], { type: "region" });

export function nomeDoPais(iso: string): string {
  return nomes.of(iso) ?? iso;
}

let memo: PaisTelefone[] | null = null;

/** A lista não muda com o tempo: calculada uma vez por processo do servidor. */
export function listarPaises(): PaisTelefone[] {
  if (memo) return memo;
  const todos = getCountries().map((iso: CountryCode) => ({
    iso,
    nome: nomeDoPais(iso),
    ddi: getCountryCallingCode(iso),
    exemplo: getExampleNumber(iso, exemplosCelular)?.formatInternational() ?? "",
  }));
  const brasil = todos.find((p) => p.iso === "BR")!;
  const demais = todos.filter((p) => p.iso !== "BR").sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  memo = [brasil, ...demais];
  return memo;
}

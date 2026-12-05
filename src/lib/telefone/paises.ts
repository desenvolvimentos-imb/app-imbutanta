// Lista de países para o campo "País do número". SÓ SERVIDOR (usa `libphonenumber-js`): a tela recebe a lista pronta como dados simples.
// Nomes em português por `Intl.DisplayNames` (embutido no Node e nos navegadores; sem dependência nova).
import { getCountries, getCountryCallingCode, getExampleNumber, type CountryCode } from "libphonenumber-js/max";
import exemplosCelular from "libphonenumber-js/examples.mobile.json";

export type PaisTelefone = { iso: string; nome: string; ddi: string; exemplo: string };

const nomes = new Intl.DisplayNames(["pt-BR"], { type: "region" });

export function nomeDoPais(iso: string): string {
  return nomes.of(iso) ?? iso;
}

export function listarPaises(): PaisTelefone[] {
  const todos = getCountries().map((iso: CountryCode) => ({
    iso,
    nome: nomeDoPais(iso),
    ddi: getCountryCallingCode(iso),
    exemplo: getExampleNumber(iso, exemplosCelular)?.formatInternational() ?? "",
  }));
  const brasil = todos.find((p) => p.iso === "BR")!;
  const demais = todos.filter((p) => p.iso !== "BR").sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return [brasil, ...demais];
}

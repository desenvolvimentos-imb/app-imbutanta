// Os filtros de dados são listas de seleção (028, `SeletorDeFiltro`): um <select> cujo nome acessível é o rótulo ("Ministério",
// "Situação"…). `escolherFiltro` escolhe a opção pelo texto e espera a navegação terminar; `opcoesDoFiltro` lista o que a pessoa vê.
import type { Locator, Page } from "@playwright/test";

/** A lista de seleção do filtro, achada pelo rótulo ou nome acessível. */
export const filtro = (page: Page, nome: string | RegExp): Locator => page.getByRole("combobox", { name: nome });

/** Escolhe a opção (pelo texto) e espera o endereço mudar, já que cada opção é uma navegação. */
export async function escolherFiltro(page: Page, nome: string | RegExp, opcao: string | RegExp) {
  const campo = filtro(page, nome);
  const antes = page.url();
  const alvo = typeof opcao === "string" ? { label: opcao } : { label: (await campo.locator("option").allTextContents()).find((t) => opcao.test(t)) ?? "" };
  await campo.selectOption(alvo);
  // Opção que leva ao mesmo endereço não navega; as demais sim.
  await page.waitForURL((u) => u.toString() !== antes, { timeout: 5000 }).catch(() => undefined);
}

/** Os textos das opções do filtro, na ordem em que aparecem. */
export async function opcoesDoFiltro(page: Page, nome: string | RegExp): Promise<string[]> {
  return (await filtro(page, nome).locator("option").allTextContents()).map((t) => t.trim());
}

/** A opção atualmente escolhida. */
export async function opcaoAtual(page: Page, nome: string | RegExp): Promise<string> {
  return filtro(page, nome).evaluate((el) => (el as HTMLSelectElement).selectedOptions[0]?.textContent?.trim() ?? "");
}

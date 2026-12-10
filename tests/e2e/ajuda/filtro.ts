// O filtro de escopo (Todos, Da igreja/Gerais, ministérios) vira um botão "Ministério: …" que abre uma folha quando há muitas
// opções (021, `FiltroEmFolha`); com poucas continuam as pílulas. Este ajudante deixa as opções à mostra nos dois casos e devolve o
// grupo de navegação, para o teste clicar no link da opção do mesmo jeito.
import type { Locator, Page } from "@playwright/test";

export async function abrirFiltro(page: Page, nome: string): Promise<Locator> {
  const nav = page.getByRole("navigation", { name: nome });
  const botao = nav.getByRole("button", { name: /^Ministério:/ });
  if ((await botao.count()) > 0 && (await botao.getAttribute("aria-expanded")) !== "true") await botao.click();
  return nav;
}

// Ajuda para testes (022): as listas de pessoas têm duas apresentações (tabela a partir de 1024 px; linhas compactas com o botão
// "Ações" abaixo disso). Estas funções fazem o mesmo teste valer nas duas, sem repetir o "abrir a folha de ações".
import type { Locator, Page } from "@playwright/test";

/** Só o que aparece na tela (a outra apresentação fica escondida no HTML). */
export const visivel = (l: Locator) => l.filter({ visible: true });

/** A linha da pessoa (linha de tabela ou item da lista compacta), apenas a visível. */
export const linhaDe = (page: Page, nome: string) =>
  visivel(page.getByRole("row").or(page.getByRole("listitem")).filter({ hasText: nome }));

/**
 * Onde estão as ações da pessoa: quando o botão "Ações de {nome}" está na tela (celular; e, desde a 028, também a tabela da Equipe e a
 * de Usuários) abre a folha e devolve o painel; nas demais tabelas do computador (aprovações, disponibilidade...) devolve a linha, onde
 * as ações já estão. Nos dois casos o nome acessível dos botões é o de sempre.
 */
export async function acoesDe(page: Page, nome: string): Promise<Locator> {
  const abrir = page.getByRole("button", { name: `Ações de ${nome}` }).first();
  if (await abrir.isVisible()) {
    await abrir.click();
    return page.getByRole("dialog", { name: nome });
  }
  return linhaDe(page, nome);
}

/** Abre uma seção recolhível do painel da pessoa (Equipe, 027) se ainda estiver fechada, e devolve o painel. */
export async function abrirSecao(painel: Locator, titulo: string): Promise<Locator> {
  const resumo = painel.locator("summary", { hasText: titulo }).first();
  const aberta = await resumo.evaluate((el) => (el.parentElement as HTMLDetailsElement).open);
  if (!aberta) await resumo.click();
  return painel;
}

/** Abre a folha de ações da pessoa pelo botão "Ações" (nas duas larguras, desde a 028) e devolve o painel. */
export async function abrirFolhaDe(page: Page, nome: string): Promise<Locator> {
  await page.getByRole("button", { name: `Ações de ${nome}` }).first().click();
  const painel = page.getByRole("dialog", { name: nome });
  await painel.waitFor();
  return painel;
}

/** Distância do diálogo até cada borda da janela, em px (a folha centralizada tem as quatro iguais, 028). */
export async function medirMargens(page: Page, nome: string) {
  return page.getByRole("dialog", { name: nome }).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { esquerda: r.left, direita: window.innerWidth - r.right, topo: r.top, base: window.innerHeight - r.bottom };
  });
}

/** Fecha a folha de ações, se estiver aberta (Esc). */
export async function fecharFolha(page: Page) {
  if (await page.getByRole("dialog").isVisible()) await page.keyboard.press("Escape");
}

/**
 * Em "Usuários" cada grupo mostra só as primeiras 20 pessoas: escreve o nome em TODOS os campos de busca visíveis, para a pessoa
 * aparecer qualquer que seja o grupo em que esteja (e depois de mudar de grupo).
 */
export async function buscarUsuario(page: Page, nome: string) {
  const campos = await visivel(page.getByRole("searchbox", { name: "Buscar pessoa por nome" })).all();
  for (const c of campos) await c.fill(nome);
}

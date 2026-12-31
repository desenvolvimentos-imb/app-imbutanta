// Ajuda para os testes da navegação de mês (028): Agenda e Participações do mês usam a mesma peça (`NavegacaoDeMes`). Estas funções medem
// onde ficam o nome do mês, os botões anterior e próximo e o "Hoje", para conferir a disposição do celular e a do computador.
import { expect, type Locator } from "@playwright/test";

type Caixa = { x: number; y: number; width: number; height: number };

const centroY = (c: Caixa) => c.y + c.height / 2;

/** As caixas da navegação: nome do mês (o `<h2>`), "Mês anterior", "Próximo mês" e, se houver, "Hoje". */
export async function caixasDaNavegacao(nav: Locator) {
  const pegar = async (l: Locator) => {
    await expect(l).toBeVisible();
    return (await l.boundingBox())!;
  };
  const hoje = nav.getByRole("link", { name: "Hoje", exact: true });
  return {
    nome: await pegar(nav.getByRole("heading", { level: 2 })),
    anterior: await pegar(nav.getByRole("link", { name: "Mês anterior", exact: true })),
    proximo: await pegar(nav.getByRole("link", { name: "Próximo mês", exact: true })),
    hoje: (await hoje.count()) > 0 ? await pegar(hoje) : null,
  };
}

/** Computador: "anterior", o nome do mês e "próximo" na mesma linha, nessa ordem, com o "Hoje" junto (na mesma linha, depois). */
export async function conferirUmaLinha(nav: Locator) {
  const c = await caixasDaNavegacao(nav);
  expect(Math.abs(centroY(c.anterior) - centroY(c.nome)), "anterior e nome na mesma linha").toBeLessThanOrEqual(2);
  expect(Math.abs(centroY(c.proximo) - centroY(c.nome)), "próximo e nome na mesma linha").toBeLessThanOrEqual(2);
  expect(c.anterior.x + c.anterior.width, "anterior vem antes do nome").toBeLessThanOrEqual(c.nome.x + 1);
  expect(c.nome.x + c.nome.width, "o nome vem antes do próximo").toBeLessThanOrEqual(c.proximo.x + 1);
  if (c.hoje) {
    expect(Math.abs(centroY(c.hoje) - centroY(c.nome)), "Hoje na mesma linha").toBeLessThanOrEqual(2);
    expect(c.hoje.x, "Hoje fica depois do próximo").toBeGreaterThanOrEqual(c.proximo.x + c.proximo.width - 1);
  }
}

/** Celular: o nome do mês numa linha; abaixo dele, "anterior" e "próximo" lado a lado; o "Hoje" (se houver) numa linha própria, abaixo. */
export async function conferirNomeAcimaDosBotoes(nav: Locator) {
  const c = await caixasDaNavegacao(nav);
  expect(c.nome.y + c.nome.height, "o nome fica acima dos botões").toBeLessThanOrEqual(c.anterior.y + 1);
  expect(Math.abs(c.anterior.y - c.proximo.y), "anterior e próximo na mesma linha").toBeLessThanOrEqual(1);
  expect(c.anterior.x, "anterior à esquerda de próximo").toBeLessThan(c.proximo.x);
  if (c.hoje) expect(c.hoje.y, "Hoje abaixo dos botões").toBeGreaterThanOrEqual(c.anterior.y + c.anterior.height - 1);
}

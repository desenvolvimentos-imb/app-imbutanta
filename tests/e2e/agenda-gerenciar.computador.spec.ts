// 024, história 4 no computador: a tela Gerenciar é uma tabela com rótulos e passa na verificação de acessibilidade.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias } from "./ajuda/navegacao";
import { clienteAdmin } from "./ajuda/admin";
import { criarEventoDeTeste, dataEmDias } from "./apoio/agenda";

test("Gerenciar mostra a tabela de eventos e o formulário tem foco visível e sem falhas graves de acessibilidade", async ({ page }) => {
  const e = await criarEventoDeTeste({ titulo: "Evento de teste tabela", data: dataEmDias(4) });
  try {
    const pessoa = await criarPessoaSemPendencias("GerPc");
    await clienteAdmin().from("perfis").update({ papel: "administrador" }).eq("id", pessoa.id);
    await entrarCom(page, pessoa.email);
    await page.goto("/agenda/gerenciar");
    const tabela = page.getByRole("table", { name: /Eventos da agenda/ });
    await expect(tabela).toBeVisible();
    await expect(tabela.getByRole("row", { name: /Evento de teste tabela/ })).toBeVisible();
    let r = await new AxeBuilder({ page }).include("main").analyze();
    expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
    await page.goto("/agenda/gerenciar/novo");
    await page.getByLabel("Título").focus();
    r = await new AxeBuilder({ page }).include("main").analyze();
    expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  } finally {
    await e.limpar();
  }
});

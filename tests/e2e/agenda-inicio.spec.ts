// 024: o cartão "Próximos eventos" da tela inicial e o caminho de até 3 toques até o evento.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias } from "./ajuda/navegacao";
import { criarEventoDeTeste, dataEmDias } from "./apoio/agenda";

test("o início mostra os próximos eventos e leva ao detalhe em 2 toques", async ({ page }) => {
  const e = await criarEventoDeTeste({ titulo: "Evento de teste no início", data: dataEmDias(1) });
  try {
    const pessoa = await criarPessoaSemPendencias("Inicio");
    await entrarCom(page, pessoa.email);
    const cartao = page.getByRole("region", { name: "Próximos eventos" });
    await expect(cartao).toBeVisible();
    await expect(cartao.getByRole("link", { name: "Ver agenda" })).toHaveAttribute("href", "/agenda");
    await cartao.getByRole("link", { name: /Evento de teste no início/ }).click();
    await expect(page).toHaveURL(new RegExp(`/agenda/${e.ocorrenciaId}$`));
  } finally {
    await e.limpar();
  }
});

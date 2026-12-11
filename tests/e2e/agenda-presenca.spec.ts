// 024, história 7: "Vou" e "Não vou" (celular). Membro vê totais sem nomes; quem gerencia vê os nomes.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias } from "./ajuda/navegacao";
import { criarEventoDeTeste, dataEmDias } from "./apoio/agenda";

test("só aparece quando pedido; responder, trocar e retirar; membro vê totais sem nomes e o administrador vê os nomes", async ({ page, browser }) => {
  const sem = await criarEventoDeTeste({ titulo: "Evento de teste sem presença", data: dataEmDias(2) });
  const e = await criarEventoDeTeste({ titulo: "Evento de teste presença", data: dataEmDias(2), pedePresenca: true });
  try {
    const ana = await criarPessoaSemPendencias("PresAna");
    await entrarCom(page, ana.email);
    await page.goto(`/agenda/${sem.ocorrenciaId}`);
    await expect(page.getByRole("region", { name: "Você vai?" })).toHaveCount(0);

    await page.goto(`/agenda/${e.ocorrenciaId}`);
    const secao = page.getByRole("region", { name: "Você vai?" });
    await secao.getByRole("button", { name: /^Vou/ }).click();
    await expect(secao.getByRole("button", { name: /^Vou/ })).toHaveAttribute("aria-pressed", "true");
    await secao.getByRole("button", { name: /Não vou/ }).click();
    await expect(secao.getByRole("button", { name: /Não vou/ })).toHaveAttribute("aria-pressed", "true");
    await expect(secao.getByRole("button", { name: /^Vou/ })).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByTestId("quem-respondeu")).toHaveCount(0);
    await secao.getByRole("button", { name: /Não vou/ }).click();
    await expect(secao.getByRole("button", { name: /Não vou/ })).toHaveAttribute("aria-pressed", "false");
    await secao.getByRole("button", { name: /^Vou/ }).click();
    await expect(secao.getByRole("button", { name: /^Vou/ })).toContainText("1");

    const adm = await criarPessoaSemPendencias("PresAdm");
    await clienteAdmin().from("perfis").update({ papel: "administrador" }).eq("id", adm.id);
    const outra = await browser.newPage();
    await entrarCom(outra, adm.email);
    await outra.goto(`/agenda/${e.ocorrenciaId}`);
    await outra.getByTestId("quem-respondeu").getByText("Quem respondeu").click();
    await expect(outra.getByTestId("quem-respondeu")).toContainText("PresAna");
    await outra.close();
  } finally {
    await sem.limpar();
    await e.limpar();
  }
});

test("data que já passou não aceita resposta nova", async ({ page }) => {
  const e = await criarEventoDeTeste({ titulo: "Evento de teste passado presença", data: dataEmDias(-2), pedePresenca: true });
  try {
    const p = await criarPessoaSemPendencias("PresPassada");
    await entrarCom(page, p.email);
    await page.goto(`/agenda/${e.ocorrenciaId}`);
    await expect(page.getByText(/já passou/)).toBeVisible();
    await expect(page.getByRole("button", { name: /^Vou/ })).toBeDisabled();
  } finally {
    await e.limpar();
  }
});

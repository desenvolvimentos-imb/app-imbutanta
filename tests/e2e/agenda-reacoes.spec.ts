// 024, história 6: reações no detalhe do evento (celular). Pessoas e eventos FICTÍCIOS.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias } from "./ajuda/navegacao";
import { criarEventoDeTeste, dataEmDias } from "./apoio/agenda";

test("cinco reações com nome em texto; reagir, trocar e retirar; 'Quem reagiu' mostra nomes; sem campo de comentário", async ({ page, browser }) => {
  const e = await criarEventoDeTeste({ titulo: "Evento de teste reações", data: dataEmDias(2) });
  try {
    const ana = await criarPessoaSemPendencias("ReacaoAna");
    await entrarCom(page, ana.email);
    await page.goto(`/agenda/${e.ocorrenciaId}`);
    const secao = page.getByRole("region", { name: "Reações" });
    for (const nome of ["Curtir", "Amei", "Orar", "Celebrar", "Sorriso"]) await expect(secao.getByRole("button", { name: new RegExp(nome) })).toBeVisible();
    await expect(page.getByRole("textbox")).toHaveCount(0);

    const amei = secao.getByRole("button", { name: /Amei/ });
    await expect(amei).toHaveAttribute("aria-pressed", "false");
    await amei.click();
    await expect(amei).toHaveAttribute("aria-pressed", "true");
    await expect(amei).toContainText("1");
    await secao.getByRole("button", { name: /Orar/ }).click();
    await expect(secao.getByRole("button", { name: /Orar/ })).toHaveAttribute("aria-pressed", "true");
    await expect(amei).toHaveAttribute("aria-pressed", "false");

    // Outra pessoa vê o total e o nome.
    const bia = await criarPessoaSemPendencias("ReacaoBia");
    const outra = await browser.newPage();
    await entrarCom(outra, bia.email);
    await outra.goto(`/agenda/${e.ocorrenciaId}`);
    await expect(outra.getByRole("region", { name: "Reações" }).getByRole("button", { name: /Orar/ })).toContainText("1");
    await outra.getByText("Quem reagiu", { exact: true }).click();
    await expect(outra.getByRole("listitem").filter({ hasText: "Orar:" })).toContainText("ReacaoAna");
    await outra.close();

    await secao.getByRole("button", { name: /Orar/ }).click();
    await expect(secao.getByRole("button", { name: /Orar/ })).toHaveAttribute("aria-pressed", "false");
  } finally {
    await e.limpar();
  }
});

test("falha ao gravar mantém o estado anterior e oferece 'Tentar de novo'", async ({ page }) => {
  const e = await criarEventoDeTeste({ titulo: "Evento de teste falha", data: dataEmDias(2) });
  try {
    const p = await criarPessoaSemPendencias("ReacaoFalha");
    await entrarCom(page, p.email);
    await page.goto(`/agenda/${e.ocorrenciaId}`);
    const secao = page.getByRole("region", { name: "Reações" });
    let falhar = true;
    await page.route(`**/agenda/${e.ocorrenciaId}`, (rota) => (falhar && rota.request().method() === "POST" ? rota.abort() : rota.continue()));
    await secao.getByRole("button", { name: /Curtir/ }).click();
    await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
    await expect(secao.getByRole("button", { name: /Curtir/ })).toHaveAttribute("aria-pressed", "false");
    falhar = false;
    await page.getByRole("button", { name: "Tentar de novo" }).click();
    await expect(secao.getByRole("button", { name: /Curtir/ })).toHaveAttribute("aria-pressed", "true");
  } finally {
    await e.limpar();
  }
});

test("reações desligadas somem a linha e evento cancelado não aceita reação", async ({ page }) => {
  const desligado = await criarEventoDeTeste({ titulo: "Evento de teste sem reação", data: dataEmDias(2), permiteReacoes: false });
  const cancelado = await criarEventoDeTeste({ titulo: "Evento de teste cancelado reação", data: dataEmDias(2), cancelada: true });
  try {
    const p = await criarPessoaSemPendencias("ReacaoOff");
    await entrarCom(page, p.email);
    await page.goto(`/agenda/${desligado.ocorrenciaId}`);
    await expect(page.getByRole("region", { name: "Reações" })).toHaveCount(0);
    await page.goto(`/agenda/${cancelado.ocorrenciaId}`);
    await expect(page.getByRole("region", { name: "Reações" })).toHaveCount(0);
    await expect(page.getByText("Cancelado").first()).toBeVisible();
  } finally {
    await desligado.limpar();
    await cancelado.limpar();
  }
});

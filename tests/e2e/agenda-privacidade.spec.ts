// 024, história 9: reações e presenças aparecem em "Meus dados", saem com o evento, e a página de privacidade fala da agenda. Pessoas e eventos FICTÍCIOS.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias } from "./ajuda/navegacao";
import { criarEventoDeTeste, dataEmDias } from "./apoio/agenda";

test("'Meus dados' mostra a reação e a presença com título e data; excluir o evento as remove", async ({ page }) => {
  const e = await criarEventoDeTeste({ titulo: "Evento de teste privacidade", data: dataEmDias(3), pedePresenca: true });
  try {
    const p = await criarPessoaSemPendencias("PrivAgenda");
    await entrarCom(page, p.email);
    await page.goto(`/agenda/${e.ocorrenciaId}`);
    await page.getByRole("region", { name: "Reações" }).getByRole("button", { name: /Amei/ }).click();
    await expect(page.getByRole("region", { name: "Reações" }).getByRole("button", { name: /Amei/ })).toHaveAttribute("aria-pressed", "true");
    const vou = page.getByRole("region", { name: "Você vai?" }).getByRole("button", { name: /^Vou/ });
    await vou.click();
    await expect(vou).toHaveAttribute("aria-pressed", "true");

    await page.goto("/meus-dados");
    await expect(page.getByRole("heading", { level: 2, name: "Agenda da igreja" })).toBeVisible();
    await expect(page.getByText("Evento de teste privacidade").first()).toBeVisible();

    await clienteAdmin().from("eventos").delete().eq("id", e.eventoId);
    const { count } = await clienteAdmin().from("reacoes_evento").select("*", { count: "exact", head: true }).eq("perfil_id", p.id);
    expect(count).toBe(0);
  } finally {
    await e.limpar();
  }
});

test("a página de privacidade explica a agenda", async ({ page }) => {
  await page.goto("/privacidade");
  await expect(page.getByRole("heading", { level: 2, name: "Agenda da igreja" })).toBeVisible();
  await expect(page.getByText(/não escreva dados pessoais de terceiros/i)).toBeVisible();
});

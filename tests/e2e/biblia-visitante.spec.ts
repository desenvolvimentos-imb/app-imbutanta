// 030 (PR 5, T047): visitante (sem login). No aviso PÚBLICO a referência bíblica é texto comum, sem link (não há texto nem janela da Bíblia para quem não
// entrou); e /biblia sem login leva à entrada. Aviso 100% FICTÍCIO; asserção estrutural (nenhum link), nunca o texto bíblico.
import { expect, test } from "@playwright/test";
import { criarAvisoDireto } from "./ajuda/avisos";

test("aviso público mostra a referência como texto, sem link; /biblia sem login leva a entrar", async ({ page }) => {
  const id = await criarAvisoDireto({ ministerioId: null, publico: true, titulo: "Aviso público fictício", texto: "Leia João 3:16 e Rm 8.28 neste domingo." });
  await page.goto(`/avisos-publicos/${id}`);
  await expect(page.getByText("Leia João 3:16 e Rm 8.28 neste domingo.")).toBeVisible();
  await expect(page.locator("[data-referencia-biblica]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Abrir João/ })).toHaveCount(0);

  await page.goto("/biblia");
  await expect(page).toHaveURL(/\/entrar/);
});

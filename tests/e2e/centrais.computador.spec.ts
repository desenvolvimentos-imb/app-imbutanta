import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarLouvorDeTeste, darAptidoes, domingosDoProximoMes } from "./ajuda/louvor";

test("em computador, o mês do ministério é uma tabela (datas nas colunas) e as abas cabem numa linha", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  const [a, b] = c.pessoas;
  await darAptidoes(c.admin, a.id, [c.funcaoId("Bateria")]);
  await darAptidoes(c.admin, b.id, [c.funcaoId("Bateria")]);
  const domingos = domingosDoProximoMes();
  for (const data of domingos) {
    const { data: e, error } = await c.admin.from("escalas").insert({ ministerio_id: c.ministerioId, evento: "Culto", data, horario: "19:00" }).select("id").single();
    if (error) throw error;
    await c.admin.from("vagas_escala").insert({ escala_id: e.id, funcao_id: c.funcaoId("Bateria"), rotulo: "Bateria", perfil_id: a.id, ordem: 1 });
  }
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}`);
  const abas = page.getByRole("navigation", { name: "Seções do ministério" });
  const topos = await abas.getByRole("link").evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(topos).size).toBe(1);
  const tabela = page.getByTestId("tabela-do-mes");
  await expect(tabela).toBeVisible();
  await expect(page.getByTestId("cultos-do-mes")).toBeHidden();
  await expect(tabela.getByRole("columnheader")).toHaveCount(domingos.length + 1);
  await expect(tabela.getByRole("row").filter({ has: page.getByRole("rowheader", { name: "Bateria" }) }).getByRole("button")).toHaveCount(domingos.length);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

// 037: as regras em frases, nos Ajustes. Mudar uma vale ao salvar; as mudanças ficam no histórico, de onde dá para voltar. Os combinados com pessoas ficam
// logo abaixo. Só pessoas fictícias.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarLouvorDeTeste, darAptidoes } from "./ajuda/louvor";

test("mudar uma regra vale ao salvar, entra no histórico e dá para voltar", async ({ page }) => {
  const c = await criarLouvorDeTeste(1);
  const preferido = async () => {
    const { data: v } = await c.admin.from("versoes_regras").select("id, numero").eq("ministerio_id", c.ministerioId).order("numero", { ascending: false }).limit(1).single();
    const { data: r } = await c.admin.from("regras_ministerio").select("parametros").eq("versao_id", v!.id).eq("codigo", "limite_mensal").single();
    return [v!.numero, (r!.parametros as { preferido: number }).preferido];
  };
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/ajustes`);
  await expect(page.getByRole("heading", { name: "Como a escala é montada" })).toBeVisible();
  await expect(page.getByText("São as regras com que o app começou.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver mudanças anteriores" })).toHaveCount(0);

  await page.getByRole("button", { name: /^Cada pessoa serve até/ }).click();
  const folha = page.getByRole("dialog", { name: "Cada pessoa serve até" });
  await folha.getByLabel("Vezes no mês").selectOption("3");
  await folha.getByRole("button", { name: "Salvar" }).click();
  await expect(folha).toBeHidden();
  await expect(page.getByRole("button", { name: /^Cada pessoa serve até/ })).toContainText("3 vezes no mês");
  await expect(page.getByText(/^Última mudança em .*, por /)).toBeVisible();
  expect(await preferido()).toEqual([2, 3]);

  await page.getByRole("link", { name: "Ver mudanças anteriores" }).click();
  await expect(page.getByRole("heading", { name: "Mudanças nas regras" })).toBeVisible();
  const mudancas = page.getByRole("main").getByRole("listitem");
  await expect(mudancas).toHaveCount(2);
  await expect(mudancas.first()).toContainText("Valendo");
  await mudancas.first().getByRole("link").click();
  await expect(page.getByRole("heading", { name: "O que mudou" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Voltar a estas regras" })).toHaveCount(0);
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras/historico/1`);
  await page.getByRole("button", { name: "Voltar a estas regras" }).click();
  await page.getByRole("button", { name: "Voltar agora" }).click();
  await expect(page).toHaveURL(/\/ajustes/);
  await expect(page.getByRole("button", { name: /^Cada pessoa serve até/ })).toContainText("2 vezes no mês");
  expect(await preferido()).toEqual([3, 2]);
});

test("limite para uma função: adicionar e tirar", async ({ page }) => {
  const c = await criarLouvorDeTeste(1);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/ajustes`);
  await page.getByRole("button", { name: "Adicionar limite para uma função" }).click();
  await page.getByLabel("Quem tem a função").selectOption("Teclado");
  await page.getByRole("button", { name: "Salvar" }).click();
  const linha = page.getByRole("button", { name: /^Teclado serve até/ });
  await expect(linha).toContainText("1 vez no mês");
  await linha.click();
  await page.getByRole("button", { name: "Tirar este limite" }).click();
  await expect(linha).toHaveCount(0);
});

test("combinados com pessoas: adicionar e tirar nos Ajustes", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  const [a, b] = c.pessoas;
  await darAptidoes(c.admin, a.id, [c.funcaoId("Violão"), c.funcaoId("Vocal")]);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/ajustes`);
  const adicionar = page.getByRole("button", { name: "Adicionar combinado" });
  const folha = page.getByRole("dialog", { name: "Novo combinado" });

  await adicionar.click();
  await folha.getByLabel("Pessoa").selectOption(a.id);
  await folha.getByLabel("Uma função").selectOption({ label: "Violão" });
  await folha.getByLabel("E outra").selectOption({ label: "Vocal" });
  await folha.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText(new RegExp(`${a.nome} pode fazer .* no mesmo culto`))).toBeVisible();

  await adicionar.click();
  await folha.getByLabel("O que foi combinado").selectOption("dependencia");
  await folha.getByLabel("Pessoa", { exact: true }).selectOption(b.id);
  await folha.getByLabel("Só serve quando servir").selectOption(a.id);
  await folha.getByRole("button", { name: "Salvar" }).click();
  const frase = `${b.nome} só serve quando ${a.nome} servir`;
  await expect(page.getByText(frase)).toBeVisible();

  await page.getByRole("button", { name: `Tirar: ${frase}` }).click();
  await page.getByRole("button", { name: "Tirar combinado" }).click();
  await expect(page.getByText(frase)).toHaveCount(0);
});

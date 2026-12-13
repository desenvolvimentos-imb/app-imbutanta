// T082 (006, História 5): exportar as regras para uma IA externa: aviso ANTES dos botões, origem (edição ou
// vigente), download do arquivo sem dados de pessoas e prompt copiável. O app não fala com nenhum outro domínio.
import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { entrarCom } from "./ajuda/login";
import { criarLouvorDeTeste } from "./ajuda/louvor";

test("exportar a vigente: aviso antes dos botões, arquivo sem nomes e prompt copiável", async ({ page, context }) => {
  const c = await criarLouvorDeTeste(2);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await entrarCom(page, "lider@teste.local");
  const externas: string[] = [];
  page.on("request", (r) => { const u = new URL(r.url()); if (u.hostname !== "localhost" && u.hostname !== "127.0.0.1") externas.push(r.url()); });

  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras`);
  await page.locator("summary", { hasText: "Mais" }).click(); // 027: histórico, importar e exportar ficam em "Mais"
  await page.getByRole("link", { name: "Exportar as regras para uma IA" }).click();
  await expect(page.getByRole("heading", { name: "Exportar as regras", level: 1 })).toBeVisible();
  await expect(page.getByText("versão vigente (versão 1)")).toBeVisible();

  // O aviso vem ANTES dos botões
  const alerta = page.getByRole("note");
  await expect(alerta).toContainText("levá-lo para uma inteligência artificial fora do aplicativo");
  await expect(alerta).toContainText("Não acrescente nomes de participantes");
  const posAlerta = (await alerta.boundingBox())!.y;
  expect((await page.getByRole("button", { name: "Baixar o arquivo de regras" }).boundingBox())!.y).toBeGreaterThan(posAlerta);
  expect((await page.getByRole("button", { name: "Copiar o prompt" }).boundingBox())!.y).toBeGreaterThan(posAlerta);

  // Baixar o arquivo
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Baixar o arquivo de regras" }).click()]);
  expect(download.suggestedFilename()).toBe("regras-louvor-v1.json");
  const texto = readFileSync((await download.path())!, "utf8");
  const arquivo = JSON.parse(texto) as { formato: string; versao_formato: number; regras: { codigo: string }[] };
  expect(arquivo.formato).toBe("regras-escala-louvor");
  expect(arquivo.versao_formato).toBe(1);
  expect(arquivo.regras).toHaveLength(12);
  for (const pessoa of c.pessoas) for (const palavra of pessoa.nome.split(" ")) expect(texto).not.toContain(palavra);

  // Copiar o prompt
  await page.getByRole("button", { name: "Copiar o prompt" }).click();
  await expect(page.getByText(/Prompt copiado/)).toBeVisible();
  const copiado = await page.evaluate(() => navigator.clipboard.readText());
  expect(copiado).toContain("# Ajuste das regras de escala de um ministério de louvor");
  expect(copiado).toContain(">>> ESCREVA AQUI O QUE VOCÊ QUER MUDAR <<<");
  expect(copiado).toContain('"codigo": "limite_mensal"');
  for (const pessoa of c.pessoas) for (const palavra of pessoa.nome.split(" ")) expect(copiado).not.toContain(palavra);

  // Nenhuma requisição saiu do app para outro domínio (o app não chama IA)
  expect(externas).toEqual([]);
});

test("com uma edição aberta, exporta a edição (e diz de onde vem)", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras`);
  await page.getByRole("button", { name: "Começar a editar" }).click();
  await page.getByRole("link", { name: /Editar regra: Limite de participações por pessoa/ }).click();
  await page.getByLabel("Limite de participações por pessoa no mês").fill("3");
  await page.getByRole("button", { name: "Salvar regra" }).click();
  await expect(page.getByText("1 regra alterada")).toBeVisible();

  await page.getByRole("link", { name: "Exportar para uma IA" }).click();
  await expect(page.getByText("versão em edição").first()).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Baixar o arquivo de regras" }).click()]);
  expect(download.suggestedFilename()).toBe("regras-louvor.json");
  const arquivo = JSON.parse(readFileSync((await download.path())!, "utf8")) as { regras: { codigo: string; parametros: { preferido?: number } }[] };
  expect(arquivo.regras.find((r) => r.codigo === "limite_mensal")!.parametros.preferido).toBe(3);
});

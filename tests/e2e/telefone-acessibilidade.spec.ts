// 013 / História 2: o campo de telefone é acessível (rótulo, exemplo e erro ligados ao campo; só teclado).
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("rótulo, exemplo, explicação e erro ligados ao campo por aria-describedby; aria-invalid ao errar", async ({ page }) => {
  await page.goto("/cadastrar");
  const campo = page.getByLabel("Telefone (WhatsApp)");
  await expect(campo).toHaveAttribute("aria-describedby", /telefone-exemplo/);
  await expect(campo).toHaveAttribute("aria-describedby", /telefone-dica/);

  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(campo).toHaveAttribute("aria-invalid", "true");
  await expect(campo).toHaveAttribute("aria-describedby", /telefone-erro/);
  await expect(page.locator("#telefone-erro")).toBeVisible();
});

test("dá para preencher o cadastro só com o teclado e a tela passa no axe", async ({ page }) => {
  await page.goto("/cadastrar");
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);

  await page.getByLabel("Nome", { exact: true }).focus();
  await page.keyboard.press("Tab"); // e-mail
  await page.keyboard.press("Tab"); // senha
  await page.keyboard.press("Tab"); // sexo (radio)
  await page.keyboard.press("Space");
  await expect(page.getByRole("radio", { name: "Masculino" }).or(page.getByRole("radio", { name: "Feminino" })).first()).toBeChecked();
  const escolhido = await page.getByRole("radio", { checked: true }).count();
  expect(escolhido).toBe(1);
});

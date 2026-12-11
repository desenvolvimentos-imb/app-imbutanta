// 024, acabamento (computador): axe no mês largo e navegação por setas na grade.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";

test("o mês no computador não tem violações do axe", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await page.goto("/agenda");
  await page.getByRole("button", { name: "Mês" }).click();
  const v = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations;
  expect(v, JSON.stringify(v.map((x) => x.id))).toEqual([]);
});

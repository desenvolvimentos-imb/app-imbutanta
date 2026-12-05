// 013 / História 9: a página de privacidade descreve os dados reais e os usos limitados (constituição, princípio V).
import { expect, test } from "@playwright/test";

test("lista nome, e-mail, sexo e telefone, com finalidade, quem vê e como corrigir ou apagar; abre sem login", async ({ page }) => {
  await page.goto("/privacidade");
  await expect(page).toHaveURL(/\/privacidade$/);

  await expect(page.getByText(/Seu nome e o email/)).toBeVisible();
  await expect(page.getByText(/Seu sexo \(Masculino ou Feminino\)/)).toBeVisible();
  await expect(page.getByText(/Seu telefone \(WhatsApp\)/)).toBeVisible();
  await expect(page.getByText(/compor as vozes das escalas do Louvor/).first()).toBeVisible();
  await expect(page.getByText(/entrarem em contato com você sobre escalas/)).toBeVisible();
  await expect(page.getByText(/aparecem só para você, para os administradores/)).toBeVisible();
  await expect(page.getByText(/Colegas comuns/)).toBeVisible();
  await expect(page.getByText(/corrigir/).first()).toBeVisible();
  await expect(page.getByText(/Excluir minha conta/).first()).toBeVisible();
});

test("não diz mais que nome e e-mail são os únicos dados; informa a idade e que não há mensagens automáticas", async ({ page }) => {
  await page.goto("/privacidade");
  await expect(page.getByText(/são os únicos dados pessoais/)).toHaveCount(0);
  await expect(page.getByText(/confirmação de idade/i).first()).toBeVisible();
  await expect(page.getByText(/não envia mensagens automáticas/)).toBeVisible();
  await expect(page.getByText(/consentimento específico, separado/)).toBeVisible();
});

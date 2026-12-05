// Ajuda para testes (013): preenche os campos novos do cadastro com dados FICTÍCIOS.
import type { Page } from "@playwright/test";

export const TELEFONE_FICTICIO = "(11) 95673-2628";

/** Sexo, telefone (WhatsApp) e a confirmação de idade, na tela de cadastro ou na de completar cadastro. */
export async function preencherDadosPessoais(
  page: Page,
  opcoes: { sexo?: "Masculino" | "Feminino"; telefone?: string; idade?: boolean } = {},
) {
  await page.getByLabel(opcoes.sexo ?? "Feminino", { exact: true }).check();
  await page.getByLabel("Telefone (WhatsApp)").fill(opcoes.telefone ?? TELEFONE_FICTICIO);
  if (opcoes.idade !== false) await page.getByLabel(/Tenho 18 anos ou mais/).check();
}

/** Metadados de cadastro completo (sexo, telefone e confirmação de idade) para contas criadas pela API de administração. */
export const DADOS_META = { sexo: "feminino", telefone: "+5511956732628", telefone_pais: "BR", maioridade: true } as const;

// Ajuda para testes (013): preenche os campos novos do cadastro com dados FICTÍCIOS.
import type { Page } from "@playwright/test";

export const TELEFONE_FICTICIO = "(11) 95673-2628";

/**
 * 021: o cadastro tem dois passos num só formulário. Se o passo 1 (nome, email e senha) está na tela, clica em "Continuar" para
 * mostrar o passo 2 ("Sobre você"); se já está no passo 2, ou na tela de completar cadastro (que não tem passos), não faz nada.
 * `exact` porque "Salvar e continuar" também contém a palavra.
 */
export async function continuarParaSobreVoce(page: Page) {
  const continuar = page.getByRole("button", { name: "Continuar", exact: true });
  if (await continuar.isVisible()) await continuar.click();
}

/** Sexo, telefone (WhatsApp) e a confirmação de idade, na tela de cadastro (passa sozinho ao passo 2) ou na de completar cadastro. */
export async function preencherDadosPessoais(
  page: Page,
  opcoes: { sexo?: "Masculino" | "Feminino"; telefone?: string; idade?: boolean } = {},
) {
  await continuarParaSobreVoce(page);
  await page.getByLabel(opcoes.sexo ?? "Feminino", { exact: true }).check();
  await page.getByLabel("Telefone (WhatsApp)").fill(opcoes.telefone ?? TELEFONE_FICTICIO);
  if (opcoes.idade !== false) await page.getByLabel(/Tenho 18 anos ou mais/).check();
}

/** Metadados de cadastro completo (sexo, telefone e confirmação de idade) para contas criadas pela API de administração. */
export const DADOS_META = { sexo: "feminino", telefone: "+5511956732628", telefone_pais: "BR", maioridade: true } as const;

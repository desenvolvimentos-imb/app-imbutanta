// Feature 025: a confirmação (abertura em tela cheia, uma vez por aparelho), o controle do cartão (dispensar, 30 dias, "Não quero instalar"), o item do menu e o
// (o link do convite de notificações do iPhone para o guia é coberto em `notificacoes-aparelho.spec.ts`). Dados FICTÍCIOS.
import { expect, test } from "@playwright/test";
import { dispararInstalacaoConcluida, guiaPronto, simularTelaCheia, UA } from "./ajuda/instalacao";
import { entrarCom } from "./ajuda/login";
import { abrirMenuDaPessoa, criarPessoaSemPendencias } from "./ajuda/navegacao";

const CHAVE = "imbutanta:instalacao:v1";

test.describe("Android com Chrome", () => {
  test.use({ userAgent: UA.androidChrome });

  test("em tela cheia: 'Pronto!' aparece uma vez; depois, o cartão some e o guia diz 'Instalado neste aparelho'", async ({ page }) => {
    const p = await criarPessoaSemPendencias("InstConfirma");
    await simularTelaCheia(page);
    await entrarCom(page, p.email);
    await expect(page.getByRole("status").filter({ hasText: "Pronto! O app está instalado neste aparelho" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Instale o app no seu aparelho" })).toHaveCount(0);
    await page.reload();
    await guiaPronto(page);
    await expect(page.getByText("Pronto! O app está instalado neste aparelho")).toHaveCount(0);
    await page.goto("/instalar");
    await expect(page.getByText("Instalado neste aparelho")).toBeVisible();
  });

  test("o navegador avisa que a instalação terminou: o guia mostra a mensagem sem esperar a primeira abertura", async ({ page }) => {
    const p = await criarPessoaSemPendencias("InstConcluida");
    await entrarCom(page, p.email);
    await page.goto("/instalar");
    await guiaPronto(page);
    await dispararInstalacaoConcluida(page);
    await expect(page.getByText("Instalado! Procure o ícone IM Butantã na tela inicial")).toBeVisible();
  });

  test("'Agora não' esconde o cartão por 30 dias; 'Não quero instalar' nunca mais; o guia continua no menu", async ({ page }) => {
    const p = await criarPessoaSemPendencias("InstDispensa");
    await entrarCom(page, p.email);
    const cartao = page.getByRole("heading", { name: "Instale o app no seu aparelho" });
    const regiao = page.getByRole("region", { name: "Instale o app no seu aparelho" });
    await expect(cartao).toBeVisible();
    await regiao.getByRole("button", { name: "Agora não" }).click();
    await expect(cartao).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("heading", { name: /^Olá/ })).toBeVisible();
    await expect(cartao).toHaveCount(0);

    // 31 dias depois: o cartão volta
    await page.evaluate((c) => localStorage.setItem(c, JSON.stringify({ dispensadoEm: new Date(Date.now() - 31 * 86_400_000).toISOString() })), CHAVE);
    await page.reload();
    await expect(cartao).toBeVisible();

    await regiao.getByRole("button", { name: "Não quero instalar" }).click();
    await expect(cartao).toHaveCount(0);
    await page.evaluate((c) => localStorage.setItem(c, JSON.stringify({ naoQuero: true, dispensadoEm: new Date(Date.now() - 400 * 86_400_000).toISOString() })), CHAVE);
    await page.reload();
    await expect(page.getByRole("heading", { name: /^Olá/ })).toBeVisible();
    await expect(cartao).toHaveCount(0);

    // O guia segue acessível pelo menu da pessoa.
    await abrirMenuDaPessoa(page);
    await page.getByRole("link", { name: "Instalar o app" }).click();
    await expect(page.getByRole("heading", { name: "Instalar no Android, pelo Chrome" })).toBeVisible();
  });
});

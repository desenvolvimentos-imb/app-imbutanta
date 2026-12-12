// Feature 025: o cartão no Início e o guia na combinação certa, "Instalar agora", casos especiais (embutido, iOS antigo, não reconhecido) e "Não apareceu?".
// O navegador de teste assume o texto de cada aparelho. Dados FICTÍCIOS.
import { expect, test } from "@playwright/test";
import { dispararAlertaDeInstalacao, guiaPronto, UA } from "./ajuda/instalacao";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias, semRolagemHorizontal } from "./ajuda/navegacao";

test.describe("iPhone com Safari", () => {
  test.use({ userAgent: UA.iphoneSafari });
  test("cartão no Início, título certo, passos com o nome do botão e sem 'Instalar agora'", async ({ page }) => {
    const p = await criarPessoaSemPendencias("InstIphone");
    await entrarCom(page, p.email);
    await expect(page.getByRole("heading", { name: "Instale o app no seu aparelho" })).toBeVisible();
    await page.getByRole("link", { name: "Ver como instalar" }).click();
    await expect(page).toHaveURL(/\/instalar$/);
    await expect(page.getByRole("heading", { name: "Instalar no iPhone, pelo Safari" })).toBeVisible();
    const passos = page.getByRole("list", { name: "Passos para instalar" });
    await expect(passos.getByText("Adicionar à Tela de Início").first()).toBeVisible();
    await expect(passos.getByText("Desenho: Compartilhar (quadrado com uma seta para cima)")).toBeVisible();
    await expect(page.getByText("Os nomes dos menus podem variar um pouco")).toBeVisible();
    await expect(page.getByRole("button", { name: "Instalar agora" })).toHaveCount(0);
    await semRolagemHorizontal(page, "/instalar (iPhone)");
  });
});

test.describe("Android com Chrome", () => {
  test.use({ userAgent: UA.androidChrome });
  test("título certo; 'Instalar agora' só quando o navegador ofereceu; recusar mostra os passos manuais", async ({ page }) => {
    const p = await criarPessoaSemPendencias("InstAndroid");
    await entrarCom(page, p.email);
    await page.goto("/instalar");
    await expect(page.getByRole("heading", { name: "Instalar no Android, pelo Chrome" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Instalar agora" })).toHaveCount(0);
    await dispararAlertaDeInstalacao(page, false);
    const botao = page.getByRole("button", { name: "Instalar agora" });
    await expect(botao).toBeVisible();
    expect((await botao.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await botao.click();
    await expect(page.getByText("Tudo bem. Se mudar de ideia, siga os passos abaixo.")).toBeVisible();
    await expect(page.getByRole("list", { name: "Passos para instalar" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Instalar agora" })).toHaveCount(0);
  });

  test("aceitar a janela do sistema mostra 'Instalado! Procure o ícone IM Butantã na tela inicial'", async ({ page }) => {
    const p = await criarPessoaSemPendencias("InstAceita");
    await entrarCom(page, p.email);
    await page.goto("/instalar");
    await guiaPronto(page);
    await dispararAlertaDeInstalacao(page, true);
    await page.getByRole("button", { name: "Instalar agora" }).click();
    await expect(page.getByText("Instalado! Procure o ícone IM Butantã na tela inicial")).toBeVisible();
  });

  test("'Já instalei' orienta sem marcar como instalado; 'Não apareceu?' lista as causas que se aplicam", async ({ page }) => {
    const p = await criarPessoaSemPendencias("InstNaoApareceu");
    await entrarCom(page, p.email);
    await page.goto("/instalar");
    await guiaPronto(page);
    await page.getByRole("button", { name: "Já instalei" }).click();
    await expect(page.getByText(/abra o app por ele/)).toBeVisible();
    await expect(page.getByText("Instalado neste aparelho")).toHaveCount(0);
    await page.getByText("Não apareceu?").click();
    await expect(page.getByText("A janela de instalação foi recusada ou fechada.")).toBeVisible();
    await expect(page.getByText(/líder do seu ministério/)).toBeVisible();
  });
});

test.describe("Samsung Internet", () => {
  test.use({ userAgent: UA.androidSamsung });
  test("guia próprio", async ({ page }) => {
    const p = await criarPessoaSemPendencias("InstSamsung");
    await entrarCom(page, p.email);
    await page.goto("/instalar");
    await expect(page.getByRole("heading", { name: "Instalar no Android, pelo Samsung Internet" })).toBeVisible();
  });
});

test.describe("navegador embutido", () => {
  test.use({ userAgent: UA.iphoneInstagram });
  test("primeiro 'Abrir no navegador', depois os passos do Safari", async ({ page }) => {
    const p = await criarPessoaSemPendencias("InstEmbutido");
    await entrarCom(page, p.email);
    await page.goto("/instalar");
    await expect(page.getByText(/dentro de outro aplicativo/)).toBeVisible();
    const antes = page.getByRole("list", { name: "Como abrir no navegador" });
    await expect(antes.getByText("Abrir no navegador").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Instalar no iPhone, pelo Safari" })).toBeVisible();
    // a ordem na página: abrir no navegador vem antes dos passos de instalação
    const y1 = (await antes.boundingBox())!.y;
    const y2 = (await page.getByRole("list", { name: "Passos para instalar" }).boundingBox())!.y;
    expect(y1).toBeLessThan(y2);
  });
});

test.describe("iOS antigo com Chrome", () => {
  test.use({ userAgent: UA.iphoneChromeAntigo });
  test("diz que é preciso usar o Safari", async ({ page }) => {
    const p = await criarPessoaSemPendencias("InstIosAntigo");
    await entrarCom(page, p.email);
    await page.goto("/instalar");
    await expect(page.getByText(/só o Safari consegue instalar/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Instalar no iPhone, pelo Safari" })).toBeVisible();
  });
});

test.describe("aparelho não reconhecido", () => {
  test.use({ userAgent: UA.androidDesconhecido });
  test("guia geral e o seletor 'Não é o meu aparelho?' troca o guia", async ({ page }) => {
    const p = await criarPessoaSemPendencias("InstDesconhecido");
    await entrarCom(page, p.email);
    await page.goto("/instalar");
    await expect(page.getByRole("heading", { name: "Instalar o app", level: 2 })).toBeVisible();
    await expect(page.getByText(/Não conseguimos ter certeza/)).toBeVisible();
    await page.getByLabel("Qual é o seu aparelho?").selectOption({ label: "iPhone" });
    await expect(page.getByRole("heading", { name: "Instalar no iPhone, pelo Safari" })).toBeVisible();
    await page.getByLabel("Qual navegador você está usando?").selectOption({ label: "Firefox" });
    await expect(page.getByRole("heading", { name: "Instalar no iPhone, pelo Firefox" })).toBeVisible();
  });
});

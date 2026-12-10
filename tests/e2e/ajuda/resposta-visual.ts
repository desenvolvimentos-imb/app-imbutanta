// Ajudas dos testes da resposta visual ao toque (funcionalidade 023): atrasar o servidor, medir o tempo do primeiro sinal e
// espiar as fases da barra. O mesmo conjunto de testes roda no celular e no computador (cada arquivo `.spec.ts` o chama).
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./login";
import { navegacaoPrincipal } from "./navegacao";

/** Atrasa as respostas de NAVEGAÇÃO do Next (pedidos RSC), simulando um servidor ou uma rede lenta. */
export async function atrasarNavegacao(page: Page, ms: number) {
  await page.route("**/*", async (route) => {
    const req = route.request();
    if (req.headers()["rsc"] === "1" && req.method() === "GET") await new Promise((r) => setTimeout(r, ms));
    await route.continue();
  });
}

/** Antes de a página carregar: guarda quanto tempo leva do clique ao `data-carregando` e todas as fases da barra. */
export async function espiarSinais(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __marca: number | null; __fases: string[] };
    w.__marca = null;
    w.__fases = [];
    document.addEventListener(
      "click",
      () => {
        const t0 = performance.now();
        const o = new MutationObserver(() => {
          if (document.querySelector("[data-carregando]") && w.__marca === null) {
            w.__marca = performance.now() - t0;
            o.disconnect();
          }
        });
        o.observe(document, { attributes: true, subtree: true, attributeFilter: ["data-carregando"] });
      },
      true,
    );
    new MutationObserver((lista) => {
      for (const m of lista) if (m.attributeName === "data-fase") w.__fases.push((m.target as Element).getAttribute("data-fase") ?? "");
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ["data-fase"] });
  });
}

export const lerSinais = (page: Page) => page.evaluate(() => ({ marca: (window as unknown as { __marca: number | null }).__marca, fases: (window as unknown as { __fases: string[] }).__fases }));

/** O link "Estudos" da navegação principal (barra inferior no celular, coluna lateral no computador). */
export const linkEstudos = (page: Page) => navegacaoPrincipal(page).getByRole("link", { name: "Estudos" });

export function registrarTestes(plataforma: "celular" | "computador") {
  test.describe(`resposta visual ao toque (${plataforma})`, () => {
    test("o item tocado ganha a marca em até 100 ms, a marca some quando a tela chega e o item ativo não ganha marca", async ({ page }) => {
      await espiarSinais(page);
      await entrarCom(page, "membro@teste.local");
      await atrasarNavegacao(page, 1200);

      await linkEstudos(page).click();
      await expect(linkEstudos(page)).toHaveAttribute("data-carregando", "");
      const { marca } = await lerSinais(page);
      expect(marca, "tempo do clique ao primeiro sinal (ms)").not.toBeNull();
      expect(marca!).toBeLessThan(100);

      await expect(page).toHaveURL(/\/estudos$/);
      await expect(page.locator("[data-carregando]")).toHaveCount(0);

      // O item da tela em que a pessoa já está não ganha marca ao ser tocado de novo.
      await linkEstudos(page).click();
      await expect(page.locator("[data-carregando]")).toHaveCount(0);
    });

    test("navegação lenta: esqueleto no lugar do conteúdo, casco fixo, barra e um aviso de carregando e um de carregou", async ({ page }) => {
      await entrarCom(page, "membro@teste.local");
      await atrasarNavegacao(page, 1500);

      await linkEstudos(page).click();
      const barra = page.getByTestId("barra-de-navegacao");
      await expect(barra).toHaveAttribute("data-fase", "avancando");
      await expect(page.getByTestId("esqueleto")).toBeVisible();
      await expect(navegacaoPrincipal(page)).toBeVisible(); // o casco continua na tela
      await expect(page.getByTestId("anuncio-de-navegacao")).toHaveText("Carregando a próxima tela");
      // Esqueleto e barra fora da árvore de acessibilidade e do foco.
      await expect(barra).toHaveAttribute("aria-hidden", "true");
      expect(await page.getByTestId("esqueleto").evaluate((el) => el.hasAttribute("inert") && el.getAttribute("aria-hidden") === "true")).toBe(true);
      expect(await page.getByTestId("esqueleto").evaluate((el) => el.querySelectorAll("a,button,input,[tabindex]").length)).toBe(0);
      // Nunca texto inventado: o esqueleto só tem formas.
      expect((await page.getByTestId("esqueleto").innerText()).trim()).toBe("");

      await expect(page).toHaveURL(/\/estudos$/);
      await expect(page.getByTestId("esqueleto")).toHaveCount(0);
      await expect(barra).toHaveAttribute("data-fase", "parada");
      await expect(page.getByTestId("anuncio-de-navegacao")).toHaveText("Tela carregada");
    });

    test("navegação rápida (abaixo de 150 ms) não mostra barra nem esqueleto nem avisa o leitor de tela", async ({ page }) => {
      await espiarSinais(page);
      await entrarCom(page, "membro@teste.local");
      await linkEstudos(page).click();
      await expect(page).toHaveURL(/\/estudos$/);
      await page.waitForTimeout(500);
      const { fases } = await lerSinais(page);
      expect(fases).not.toContain("avancando");
      await expect(page.getByTestId("esqueleto")).toHaveCount(0);
      await expect(page.getByTestId("anuncio-de-navegacao")).toHaveText("");
    });

    test("tocar em outro item antes de a tela chegar passa a marca ao novo item", async ({ page }) => {
      await entrarCom(page, "membro@teste.local");
      await atrasarNavegacao(page, 2500);
      await linkEstudos(page).click();
      await expect(linkEstudos(page)).toHaveAttribute("data-carregando", "");
      const informativos = navegacaoPrincipal(page).getByRole("link", { name: "Informativos" });
      await informativos.click();
      await expect(informativos).toHaveAttribute("data-carregando", "");
      await expect(linkEstudos(page)).not.toHaveAttribute("data-carregando", "");
      await expect(page).toHaveURL(/\/informativos$/, { timeout: 20_000 });
      await expect(page.locator("[data-carregando]")).toHaveCount(0);
    });

    test("com 'reduzir movimento' nada anima: a barra é uma faixa fixa e o esqueleto fica parado", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await entrarCom(page, "membro@teste.local");
      await atrasarNavegacao(page, 1500);
      await linkEstudos(page).click();
      const barra = page.getByTestId("barra-de-navegacao");
      await expect(barra).toHaveAttribute("data-fase", "avancando");
      expect(await barra.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
      const bloco = page.getByTestId("esqueleto").locator(".esqueleto-bloco").first();
      expect(await bloco.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
      expect(await linkEstudos(page).evaluate((el) => getComputedStyle(el, "::after").animationName)).toBe("none");
    });

    test("botão que grava: indicador e verbo em até 100 ms, largura igual, sem segundo envio", async ({ page }) => {
      await page.goto("/entrar");
      await page.getByLabel("Email").fill("membro@teste.local");
      await page.getByLabel("Senha").fill("senha-errada-de-proposito");
      const botao = page.getByRole("button", { name: "Entrar" });
      const largura = (await botao.boundingBox())!.width;
      let envios = 0;
      await page.route("**/entrar", async (route) => {
        if (route.request().method() === "POST") {
          envios += 1;
          await new Promise((r) => setTimeout(r, 1500));
        }
        await route.continue();
      });
      const t0 = Date.now();
      await botao.click();
      await expect(page.getByRole("button", { name: "Entrando..." })).toBeDisabled();
      expect(Date.now() - t0).toBeLessThan(1000); // folga do Playwright; a precisão de 100 ms é medida em scripts/auditoria/medir-resposta.ts
      const emEnvio = page.getByRole("button", { name: "Entrando..." });
      expect(Math.abs((await emEnvio.boundingBox())!.width - largura)).toBeLessThanOrEqual(1);
      await emEnvio.click({ force: true }).catch(() => undefined); // segundo toque: ignorado
      await expect(page.getByRole("button", { name: "Entrar" })).toBeEnabled({ timeout: 10_000 });
      expect(envios).toBe(1);
    });
  });
}

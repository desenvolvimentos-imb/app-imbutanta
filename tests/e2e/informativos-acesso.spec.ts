// T019 (História 1 da 007): o acesso por ENDEREÇO DIRETO, no navegador, por pessoa (matriz §3). Quem não
// pode ler vê a MESMA tela de um informativo que não existe, e a rota da imagem responde 404. A conta
// pendente (que consegue entrar no app) é levada à tela de "aguardando aprovação".
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import {
  CODIGOS_DE_INFORMATIVO,
  COM_IMAGEM,
  limparInformativos,
  montarMatriz,
  QUEM_LE,
  type CodigoDeInformativo,
  type Matriz,
  type SiglaDoAtor,
} from "./ajuda/informativos";

let m: Matriz;
const ATORES: SiglaDoAtor[] = ["ADM", "LX", "LY", "PX", "EXP", "NM"];
// Os três pedidos da exigência: publicado de ministério, rascunho de ministério e rascunho geral.
const PEDIDOS: CodigoDeInformativo[] = ["X2", "X1", "G1"];
const ID_INEXISTENTE = "00000000-0000-4000-8000-000000000000";

test.beforeAll(async () => {
  await limparInformativos();
  m = await montarMatriz();
});

async function textoDaTela(page: Page) {
  return (await page.locator("main").innerText()).trim();
}

for (const sigla of ATORES) {
  test(`${sigla}: informativo por endereço direto e rota da imagem seguem a matriz`, async ({ page }) => {
    await entrarCom(page, m.atores[sigla].email);

    // A tela de "não encontrado" de referência: um id que não existe em lugar nenhum.
    await page.goto(`/informativos/${ID_INEXISTENTE}`);
    await expect(page.getByRole("heading", { level: 1, name: "Informativo não encontrado" })).toBeVisible();
    const telaDeReferencia = await textoDaTela(page);

    for (const codigo of PEDIDOS) {
      const pode = QUEM_LE[codigo].includes(sigla);
      await page.goto(`/informativos/${m.informativos[codigo]}`);
      if (pode) {
        await expect(page.getByRole("heading", { level: 1, name: m.titulos[codigo] }), `${sigla} lê ${codigo}`).toBeVisible();
      } else {
        await expect(page.getByRole("heading", { level: 1, name: "Informativo não encontrado" }), `${sigla} não lê ${codigo}`).toBeVisible();
        // Mesma tela, palavra por palavra: nada revela que o informativo existe.
        expect(await textoDaTela(page), `${sigla}: tela de ${codigo} igual à de id inexistente`).toBe(telaDeReferencia);
        await expect(page.getByText(m.titulos[codigo])).toHaveCount(0);
      }

      for (const tipo of ["leitura", "miniatura"]) {
        const resposta = await page.request.get(`/informativos/${m.informativos[codigo]}/imagem?t=${tipo}`);
        if (pode && COM_IMAGEM.includes(codigo)) {
          expect(resposta.status(), `${sigla} imagem ${tipo} de ${codigo}`).toBe(200);
          expect(resposta.headers()["content-type"]).toBe("image/jpeg");
          expect(resposta.headers()["cache-control"]).toBe("private, max-age=31536000, immutable");
          expect(resposta.headers()["x-content-type-options"]).toBe("nosniff");
        } else {
          expect(resposta.status(), `${sigla} imagem ${tipo} de ${codigo} (sem acesso ou sem imagem)`).toBe(404);
        }
      }
    }
  });
}

test("a imagem de um id inexistente tem a mesma resposta da imagem que a pessoa não pode ler", async ({ page }) => {
  await entrarCom(page, m.atores.NM.email);
  const proibida = await page.request.get(`/informativos/${m.informativos.X2}/imagem?t=leitura`);
  const inexistente = await page.request.get(`/informativos/${ID_INEXISTENTE}/imagem?t=leitura`);
  expect(proibida.status()).toBe(404);
  expect(inexistente.status()).toBe(404);
  expect(await proibida.text()).toBe(await inexistente.text());
  // Parâmetro inválido: também 404.
  const invalida = await page.request.get(`/informativos/${m.informativos.G2}/imagem?t=original`);
  expect(invalida.status()).toBe(404);
});

test("PEN (conta pendente, com login válido) é levado à tela de aguardando aprovação e a imagem dá 404", async ({ page }) => {
  await entrarCom(page, m.atores.PEN.email);
  await page.goto(`/informativos/${m.informativos.G2}`);
  await expect(page).toHaveURL(/\/aguardando-aprovacao/);
  await page.goto("/informativos");
  await expect(page).toHaveURL(/\/aguardando-aprovacao/);
  const imagem = await page.request.get(`/informativos/${m.informativos.G2}/imagem?t=leitura`);
  expect(imagem.status()).toBe(404);
});

test("o visitante sem login é levado a entrar e não alcança a imagem", async ({ page }) => {
  await page.goto(`/informativos/${m.informativos.G2}`);
  await expect(page).toHaveURL(/\/entrar/);
  // Sem login o app nem chega à rota: manda entrar (307). Nunca entrega a imagem.
  const imagem = await page.request.get(`/informativos/${m.informativos.G2}/imagem?t=leitura`, { maxRedirects: 0 });
  expect([307, 404]).toContain(imagem.status());
  expect(imagem.headers()["content-type"] ?? "").not.toContain("image/");
});

test("sanidade da massa: todo recurso tem pelo menos quem lê e quem não lê (controle positivo)", () => {
  for (const codigo of CODIGOS_DE_INFORMATIVO) {
    expect(QUEM_LE[codigo].length, codigo).toBeGreaterThan(0);
    expect(QUEM_LE[codigo].length, codigo).toBeLessThan(12);
  }
});

// T019 (História 1 da 011): o acesso ao quiz por ENDEREÇO DIRETO, no navegador, por pessoa (matriz §3). Quem não pode ver (ou
// o quiz em rascunho, ou o estudo em rascunho, ou id inexistente) vê EXATAMENTE a mesma tela "Quiz não disponível". PEN vai à
// espera de aprovação e o visitante à entrada. RF-012 na rede: antes do envio nenhuma resposta contém a explicação nem o gabarito.
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos } from "./ajuda/estudos";
import { limparQuizzes, montarMatrizQuiz, type MatrizQuiz } from "./ajuda/quiz";

let m: MatrizQuiz;
const ID_INEXISTENTE = "00000000-0000-4000-8000-000000000000";

test.beforeAll(async () => {
  await limparEstudos();
  await limparQuizzes();
  m = await montarMatrizQuiz();
});

async function estruturaDaTela(page: Page) {
  return page.locator("main").evaluate((el) => el.innerHTML.replace(/\b(id|for|aria-labelledby)="[^"]*"/g, ""));
}

test("visitante vai para a entrada; a página pública não lista nem linka quizzes", async ({ page }) => {
  await page.goto(`/estudos/${m.estudos.G2}/quiz`);
  await expect(page).toHaveURL(/\/entrar/);
  await page.goto("/");
  await expect(page.locator("a[href*='/quiz']")).toHaveCount(0);
});

test("conta pendente é levada à tela de aguardando aprovação", async ({ page }) => {
  await entrarCom(page, m.atores.PEN.email);
  await page.goto(`/estudos/${m.estudos.G2}/quiz`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/aguard|aprova/i);
  await expect(page.getByTestId("quiz-responder")).toHaveCount(0);
});

test("PX abre o quiz do próprio ministério por endereço direto", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto(`/estudos/${m.estudos.X2}/quiz`);
  await expect(page.getByTestId("progresso-quiz")).toHaveText("Pergunta 1 de 3");
});

for (const sigla of ["EXP", "NM", "LY"] as const) {
  test(`${sigla}: quiz de X, quiz em rascunho, estudo em rascunho e id inexistente dão a MESMA tela`, async ({ page }) => {
    await entrarCom(page, m.atores[sigla].email);
    await page.goto(`/estudos/${ID_INEXISTENTE}/quiz`);
    await expect(page.getByRole("heading", { level: 1, name: "Quiz não disponível" })).toBeVisible();
    const referencia = await estruturaDaTela(page);
    const pedidos = [m.estudos.X2, m.estudos.G1, m.estudos.Y2, m.estudos.X1];
    for (const estudo of pedidos) {
      await page.goto(`/estudos/${estudo}/quiz`);
      await expect(page.getByRole("heading", { level: 1, name: "Quiz não disponível" }), `${sigla} em ${estudo}`).toBeVisible();
      expect(await estruturaDaTela(page), `${sigla}: tela igual em ${estudo}`).toBe(referencia);
    }
  });
}

test("RF-012 na rede: antes do envio nenhuma resposta traz o gabarito nem a explicação; depois do envio a correção aparece", async ({ page }) => {
  const corpos: string[] = [];
  page.on("response", async (r) => {
    const tipo = r.headers()["content-type"] ?? "";
    if (/json|text|html|javascript|x-component/i.test(tipo) && !/\.js(\?|$)/.test(r.url())) {
      try {
        corpos.push(await r.text());
      } catch {
        /* resposta sem corpo */
      }
    }
  });
  await entrarCom(page, m.atores.PX.email);
  await page.goto(`/estudos/${m.estudos.G2}/quiz`);
  for (const [i, n] of [2, 3, 1].entries()) {
    await page.getByRole("radio", { name: `Alternativa ${n} da pergunta ${i + 1} (QG2)` }).check();
    if (i < 2) await page.getByRole("button", { name: "Próxima" }).click();
  }
  await page.getByRole("button", { name: "Revisar e enviar" }).click();
  const antes = corpos.join("\n");
  expect(antes).toContain("Pergunta 1 do QG2?"); // controle positivo: o texto das perguntas passou pela rede
  expect(antes).not.toMatch(/Explicação fictícia/);
  expect(antes).not.toMatch(/correta_id|"correta"|gabarito/i);
  await page.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(page.getByTestId("resultado-titulo")).toHaveText("Você acertou 3 de 3");
  await expect(page.getByTestId("item-resultado").first()).toContainText("Explicação fictícia da pergunta 1 (QG2).");
});

// Acesso DIRETO ao servidor de dados com a sessão de um leitor (como alguém abrindo as ferramentas do navegador): o gabarito é recusado
// por permissão, não devolvido vazio. Falha se alguém conceder leitura da tabela do gabarito (sabotagem 1 da T072).
test("RF-012 acesso direto: o leitor pede o gabarito ao servidor de dados e recebe permissão negada", async ({ page }) => {
  const { clientePublico } = await import("./ajuda/admin");
  const { SENHA } = await import("./ajuda/email");
  const publico = clientePublico();
  const { data, error } = await publico.auth.signInWithPassword({ email: m.atores.PX.email, password: SENHA });
  if (error || !data.session) throw error ?? new Error("sem sessão");
  const url = (publico as unknown as { supabaseUrl: string }).supabaseUrl;
  const chave = (publico as unknown as { supabaseKey: string }).supabaseKey;
  const cabecalhos = { apikey: chave, Authorization: `Bearer ${data.session.access_token}` };
  const gabarito = await page.request.get(`${url}/rest/v1/gabaritos_quiz?select=*`, { headers: cabecalhos });
  expect(gabarito.status()).toBe(403);
  expect((await gabarito.json()).code).toBe("42501");
  // Controle positivo: a mesma chamada autenticada às PERGUNTAS funciona (a negação acima é do gabarito, não da chamada).
  const perguntas = await page.request.get(`${url}/rest/v1/perguntas_quiz?select=id&limit=1`, { headers: cabecalhos });
  expect(perguntas.status()).toBe(200);
});

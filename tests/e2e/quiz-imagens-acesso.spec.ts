// Feature 016: acesso ao endereço direto da imagem. Quem pode lê; quem não pode recebe o MESMO 404 de uma imagem inexistente;
// o rascunho é só de quem gerencia; despublicar tira a imagem do leitor. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { criarQuizDireto, limparQuizzes } from "./ajuda/quiz";
import { criarImagemDireta } from "./ajuda/imagens-quiz";
import { clienteAdmin } from "./ajuda/admin";

let m: MatrizEstudos;
let imgRascunho: string;
let imgPublicado: string;
let quizPublicado: string;
const INEXISTENTE = "00000000-0000-0000-0000-000000000000";

test.beforeAll(async () => {
  await limparEstudos();
  await limparQuizzes();
  m = await montarMatrizEstudos();
  const g1 = await criarQuizDireto({ estudoId: m.estudos.G1, estado: "rascunho", rotulo: "QG1" });
  imgRascunho = await criarImagemDireta({ quiz: g1 });
  const g2 = await criarQuizDireto({ estudoId: m.estudos.G2, rotulo: "QG2" });
  quizPublicado = g2.quizId;
  imgPublicado = await criarImagemDireta({ quiz: g2 });
});

const url = (estudo: string, img: string) => `/estudos/${estudo}/quiz/imagem/${img}?t=leitura`;

test("leitor lê o publicado; o rascunho só quem gerencia; a negativa é igual à imagem inexistente", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  expect((await page.request.get(url(m.estudos.G2, imgPublicado))).status()).toBe(200);
  const negada = await page.request.get(url(m.estudos.G1, imgRascunho));
  const inexistente = await page.request.get(url(m.estudos.G1, INEXISTENTE));
  expect(negada.status()).toBe(404);
  expect(inexistente.status()).toBe(404);
  expect(await negada.text()).toBe(await inexistente.text());
  expect(negada.headers()["content-type"]).toBe(inexistente.headers()["content-type"]);
  // estudo trocado na rota não entrega a imagem de outro estudo
  expect((await page.request.get(url(m.estudos.G1, imgPublicado))).status()).toBe(404);
});

test("quem gerencia lê o rascunho", async ({ page }) => {
  await entrarCom(page, m.atores.ADM.email);
  expect((await page.request.get(url(m.estudos.G1, imgRascunho))).status()).toBe(200);
});

test("despublicar o quiz tira a imagem do leitor", async ({ page }) => {
  await clienteAdmin().from("quizzes").update({ situacao: "rascunho" }).eq("id", quizPublicado);
  await entrarCom(page, m.atores.PX.email);
  expect((await page.request.get(url(m.estudos.G2, imgPublicado))).status()).toBe(404);
  await clienteAdmin().from("quizzes").update({ situacao: "publicado" }).eq("id", quizPublicado);
  expect((await page.request.get(url(m.estudos.G2, imgPublicado))).status()).toBe(200);
});

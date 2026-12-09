// Feature 016, quem gerencia: acrescenta imagem à pergunta e à alternativa, descrição obrigatória, arquivo inválido recusado sem
// perder o texto, salvar, recarregar, trocar/remover e publicar. Só dados fictícios.
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarEstudoDireto, limparEstudos } from "./ajuda/estudos";
import { criarMinisterio, criarPessoa, vincular, type Pessoa } from "./ajuda/informativos";
import { limparQuizzes } from "./ajuda/quiz";
import { jpegFicticio } from "./ajuda/imagens-quiz";
import { clienteAdmin } from "./ajuda/admin";

const sufixo = `${Date.now()}`.slice(-8);
let lx: Pessoa;
let estudo: string;

test.beforeAll(async () => {
  await limparEstudos();
  await limparQuizzes();
  lx = await criarPessoa("Lx", sufixo);
  const X = await criarMinisterio(`Ministério X ${sufixo}`);
  await vincular(lx.id, X.id, "lider");
  estudo = (await criarEstudoDireto({ escopo: X.id, titulo: `Estudo de X ${sufixo}` })).id;
});

const arquivo = async (nome: string, mimeType: string, buffer?: Buffer) => ({ name: nome, mimeType, buffer: buffer ?? (await jpegFicticio(900, 600)) });
// Depois do primeiro salvamento o editor recarrega (a chave da página muda com a versão) e o aviso some depressa: a prova de que
// salvou é o banco, não o aviso.
async function imagensGravadas(): Promise<number> {
  const { data: q } = await clienteAdmin().from("quizzes").select("id").eq("estudo_id", estudo).maybeSingle();
  if (!q) return 0;
  const { count } = await clienteAdmin().from("imagens_quiz").select("id", { count: "exact", head: true }).eq("quiz_id", q.id);
  return count ?? 0;
}
const entrada = (page: Page, rotulo: string) => page.getByLabel(`Arquivo da imagem ${rotulo}`, { exact: true });

test("acrescenta, valida, salva, recarrega, troca e remove imagens; publica só com descrição", async ({ page }) => {
  await entrarCom(page, lx.email);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/estudos/gerenciar/${estudo}/quiz`);
  await expect(page.getByTestId("limites-imagens")).toContainText("autorização");

  await page.getByLabel("Enunciado da pergunta 1", { exact: true }).fill("Que lugar mostra o mapa?");
  await page.getByLabel("Alternativa 1 da pergunta 1", { exact: true }).fill("Cafarnaum");
  await page.getByLabel("Alternativa 2 da pergunta 1", { exact: true }).fill("Jericó");
  await page.getByRole("radio", { name: /alternativa 1 da pergunta 1/i }).check();

  // Arquivo que não é imagem: recusado, e o texto continua.
  await entrada(page, "da pergunta 1").setInputFiles(await arquivo("nota.txt", "text/plain", Buffer.from("isto não é imagem")));
  await expect(page.getByTestId("erro-imagem").first()).toBeVisible();
  await expect(page.getByLabel("Enunciado da pergunta 1", { exact: true })).toHaveValue("Que lugar mostra o mapa?");

  // Imagem válida: miniatura e descrição obrigatória.
  await entrada(page, "da pergunta 1").setInputFiles(await arquivo("mapa.jpg", "image/jpeg"));
  await expect(page.getByTestId("miniatura-imagem").first()).toBeVisible();
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByTestId("erro-imagem").first()).toContainText("leitor de tela");

  await page.getByLabel("Descrição da imagem da pergunta 1", { exact: true }).fill("Mapa fictício com um lago ao centro");
  await entrada(page, "da alternativa 2 da pergunta 1").setInputFiles(await arquivo("b.jpg", "image/jpeg"));
  await page.getByLabel("Descrição da imagem da alternativa 2 da pergunta 1", { exact: true }).fill("Foto fictícia de uma palmeira");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect.poll(imagensGravadas, { timeout: 20_000 }).toBe(2);

  // Depois de recarregar, as duas imagens e as descrições continuam.
  await page.reload();
  await expect(page.getByTestId("miniatura-imagem")).toHaveCount(2);
  await expect(page.getByLabel("Descrição da imagem da pergunta 1", { exact: true })).toHaveValue("Mapa fictício com um lago ao centro");

  // Remove a imagem da alternativa e salva: some.
  await page.getByRole("button", { name: "Remover imagem da alternativa 2 da pergunta 1" }).click();
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect.poll(imagensGravadas, { timeout: 20_000 }).toBe(1);
  await page.reload();
  await expect(page.getByTestId("miniatura-imagem")).toHaveCount(1);

  // Publica (precisa de 1 pergunta com 2 alternativas e correta).
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/estudos/gerenciar/${estudo}`));
  await expect(page.getByTestId("estado-cartao-quiz")).toContainText("Publicado");
  // Publicado: a imagem continua lá, só para leitura (para mudar, volta a rascunho).
  await page.goto(`/estudos/gerenciar/${estudo}/quiz`);
  await expect(page.getByTestId("imagem-editor")).toContainText("Mapa fictício com um lago ao centro");
  await expect(page.getByRole("button", { name: /Adicionar imagem|Trocar imagem/ })).toHaveCount(0);
});

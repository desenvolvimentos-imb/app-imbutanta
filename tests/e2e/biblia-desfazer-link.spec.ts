// 030 (PR 2, T059): quem gere o aviso mantém um link bíblico indevido como texto, para TODOS os leitores; quem só lê não vê a ação.
// Pessoas e aviso 100% FICTÍCIOS. Asserções estruturais (quantos links, que a ação existe), nunca o texto bíblico.
import { expect, test } from "@playwright/test";
import { criarAvisoDireto, criarPessoa } from "./ajuda/avisos";
import { entrarCom } from "./ajuda/login";

const sufixo = `${Date.now()}`.slice(-8);
const LINKS = "[data-referencia-biblica]";

test("manter como texto vale para todos os leitores; voltar a ligar desfaz; quem só lê não vê a ação", async ({ browser }) => {
  const adm = await criarPessoa("Adm", sufixo, { administrador: true });
  const leitor = await criarPessoa("Leitor", sufixo);
  const id = await criarAvisoDireto({ ministerioId: null, titulo: "Aviso fictício de links", texto: "Leia João 3:16 e Rm 8.28 neste domingo." });

  const lendo = await (await browser.newContext()).newPage();
  await entrarCom(lendo, leitor.email);
  await lendo.goto(`/avisos/${id}`);
  await expect(lendo.locator(LINKS)).toHaveCount(2);
  await expect(lendo.getByTestId("referencias-do-aviso")).toHaveCount(0); // quem lê não tem a lista de decisões

  const autor = await (await browser.newContext()).newPage();
  await entrarCom(autor, adm.email);
  await autor.goto(`/avisos/gerenciar/${id}/visualizar`);
  const lista = autor.getByTestId("referencias-do-aviso");
  await expect(lista.getByRole("listitem")).toHaveCount(2);

  // Mantém "Rm 8.28" como texto: o link some na própria visualização e para quem lê.
  await lista.getByRole("button", { name: "Manter como texto: Rm 8.28" }).click();
  await expect(lista.getByRole("button", { name: "Voltar a ligar: Rm 8.28" })).toBeVisible();
  await expect(autor.locator(LINKS)).toHaveCount(1);
  await lendo.reload();
  await expect(lendo.locator(LINKS)).toHaveCount(1);
  await expect(lendo.getByText("Rm 8.28", { exact: false })).toBeVisible(); // o texto continua lá, só sem link

  // Voltar a ligar devolve o link para todos.
  await lista.getByRole("button", { name: "Voltar a ligar: Rm 8.28" }).click();
  await expect(lista.getByRole("button", { name: "Manter como texto: Rm 8.28" })).toBeVisible();
  await lendo.reload();
  await expect(lendo.locator(LINKS)).toHaveCount(2);

  // Quem só lê não chega à tela de visualização da gestão.
  await lendo.goto(`/avisos/gerenciar/${id}/visualizar`);
  await expect(lendo.getByTestId("referencias-do-aviso")).toHaveCount(0);
});

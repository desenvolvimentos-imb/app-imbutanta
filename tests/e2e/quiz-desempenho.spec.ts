// T071 (CS-010): quiz de 20 perguntas x 5 alternativas. Com a rede limitada como a de um celular comum (o perfil de `scripts/auditoria/`:
// 1,6 Mbps de descida, 750 kbps de subida e 150 ms de ida e volta), a primeira pergunta aparece em até 2 s depois do toque em "Fazer quiz" e o
// resultado em até 2 s depois do envio. O orçamento vale para o servidor de PRODUÇÃO (o do CI); o servidor de desenvolvimento compila ao
// navegar, então ganha folga e só informa o tempo (a medição que vale vai para as Notas e o PR). Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarEstudoDireto, limparEstudos } from "./ajuda/estudos";
import { criarPessoa } from "./ajuda/informativos";
import { criarQuizDireto, limparQuizzes, type PerguntaDireta } from "./ajuda/quiz";
import { PERFIL_PADRAO } from "../../scripts/auditoria/lib/perfil";

const ORCAMENTO_MS = process.env.CI ? 2000 : 12_000;

test("20 perguntas de 5 alternativas: primeira pergunta e resultado em até 2 s com rede de celular", async ({ page }) => {
  test.setTimeout(180_000);
  await limparEstudos();
  await limparQuizzes();
  const sufixo = `${Date.now()}`.slice(-8);
  const leitor = await criarPessoa("LeitorQuizDesempenho", sufixo);
  const estudo = await criarEstudoDireto({ escopo: null, titulo: `Estudo com quiz grande ${sufixo}` });
  const perguntas: PerguntaDireta[] = Array.from({ length: 20 }, (_, i) => ({
    enunciado: `Pergunta ${i + 1} do quiz grande, com um enunciado razoavelmente longo para ocupar espaço na tela do celular?`,
    explicacao: `Explicação fictícia da pergunta ${i + 1}, com bastante texto para pesar um pouco na resposta do envio.`,
    alternativas: Array.from({ length: 5 }, (_, j) => `Alternativa ${j + 1} da pergunta ${i + 1}, com um texto de tamanho médio`),
    correta: (i % 5) + 1,
  }));
  await criarQuizDireto({ estudoId: estudo.id, perguntas, rotulo: "Grande" });

  await entrarCom(page, leitor.email);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/estudos/${estudo.id}`); // aquece (no desenvolvimento, compila as rotas)
  await page.getByRole("link", { name: "Fazer quiz", exact: true }).click();
  await expect(page.getByTestId("progresso-quiz")).toHaveText("Pergunta 1 de 20");
  await page.goto(`/estudos/${estudo.id}/quiz`);
  for (let i = 0; i < 20; i++) {
    await page.getByRole("radio", { name: new RegExp(`^Alternativa ${(i % 5) + 1} da pergunta ${i + 1},`) }).check();
    if (i < 19) await page.getByRole("button", { name: "Próxima" }).click();
  }
  await page.getByRole("button", { name: "Revisar e enviar" }).click();
  await page.getByRole("button", { name: /^Enviar/ }).click();
  await expect(page.getByText("Você acertou 20 de 20")).toBeVisible(); // aquece o envio

  // Medição: rede limitada e cache vazio.
  await page.goto(`/estudos/${estudo.id}`);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.clearBrowserCache");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: PERFIL_PADRAO.rede.latenciaMs,
    downloadThroughput: (PERFIL_PADRAO.rede.descidaKbps * 1000) / 8,
    uploadThroughput: (PERFIL_PADRAO.rede.subidaKbps * 1000) / 8,
  });
  const link = page.getByRole("link", { name: /Refazer quiz/ });
  const t0 = Date.now();
  await link.click();
  await expect(page.getByTestId("progresso-quiz")).toHaveText("Pergunta 1 de 20");
  const primeira = Date.now() - t0;
  console.log(`[quiz] 20x5, rede de celular: primeira pergunta em ${primeira} ms`);
  expect(primeira).toBeLessThanOrEqual(ORCAMENTO_MS);

  for (let i = 0; i < 20; i++) {
    await page.getByRole("radio", { name: new RegExp(`^Alternativa ${(i % 5) + 1} da pergunta ${i + 1},`) }).check();
    if (i < 19) await page.getByRole("button", { name: "Próxima" }).click();
  }
  await page.getByRole("button", { name: "Revisar e enviar" }).click();
  const t1 = Date.now();
  await page.getByRole("button", { name: /^Enviar/ }).click();
  await expect(page.getByText("Você acertou 20 de 20")).toBeVisible();
  const resultado = Date.now() - t1;
  console.log(`[quiz] 20x5, rede de celular: resultado em ${resultado} ms`);
  expect(resultado).toBeLessThanOrEqual(ORCAMENTO_MS);
});

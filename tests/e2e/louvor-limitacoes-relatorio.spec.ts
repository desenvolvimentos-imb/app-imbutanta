// T092 (História 5 da 005): depois de gerar, o líder consulta as limitações (por data, com o motivo) e
// o relatório do mês (todos os participantes, inclusive com zero). O relatório acompanha as edições; as
// limitações continuam sendo as da geração. Só pessoas fictícias.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarConsultaDeTeste, criarLouvorDeTeste, darAptidoes, domingosDoProximoMes } from "./ajuda/louvor";

test("limitações da última geração e relatório do mês, que reflete as edições", async ({ page }) => {
  const c = await criarLouvorDeTeste(4);
  const [a, b, v3, semResposta] = c.pessoas;
  await darAptidoes(c.admin, a.id, [c.funcaoId("Bateria")]);
  await darAptidoes(c.admin, b.id, [c.funcaoId("Bateria")]);
  await darAptidoes(c.admin, v3.id, [c.funcaoId("Vocal 3")]);
  await darAptidoes(c.admin, semResposta.id, [c.funcaoId("Violão")]);
  const domingos = domingosDoProximoMes().slice(0, 2);
  const consulta = await criarConsultaDeTeste(c.admin, c.ministerioId, `Consulta ${c.sufixo}`, domingos, {
    [a.id]: "DD", [b.id]: "DD", [v3.id]: "DD",
  });

  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/louvor/limitacoes`);
  await expect(page.getByText("Nenhuma geração feita ainda.")).toBeVisible();

  // Gerar
  await page.goto(`/ministerios/${c.ministerioId}/louvor/gerar?consulta=${consulta.consultaId}`);
  await page.getByRole("button", { name: "Conferir antes de gerar" }).click();
  await page.getByRole("button", { name: "Gerar escalas" }).click();
  await expect(page.getByText("2 escalas criadas em rascunho.")).toBeVisible();

  // ===== Limitações =====
  await page.getByRole("link", { name: "Ver as limitações da geração" }).click();
  await expect(page.getByText(/Gerada em .* por /)).toBeVisible();
  await expect(page.getByText(/Fica aqui até a próxima geração/)).toBeVisible();
  // No celular são cartões por data; no computador (028) é uma tabela no envelope dos relatórios. O texto existe nas duas versões (uma fica escondida).
  await expect(page.getByText(/Teclado:.*nenhuma pessoa tem aptidão/).filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByText(/Decisão do líder/).filter({ visible: true }).first()).toBeVisible(); // ninguém no Áudio
  const textoLimitacoes = await page.locator("main").innerText();
  const enderecoDasLimitacoes = page.url(); // com o mês gerado (036): o selo do topo é o desse mês

  // ===== Relatório =====
  const mes = domingos[0].slice(0, 7);
  await page.goto(`/ministerios/${c.ministerioId}/louvor/relatorio?mes=${mes}`);
  await expect(page.getByRole("heading", { name: "Resultado do mês", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Relatório", exact: true })).toHaveAttribute("aria-current", "page");
  // Em celular mostra os cartões (a tabela é do tamanho "md" para cima)
  const cartoes = page.locator("ul.md\\:hidden > li");
  await expect(cartoes.filter({ hasText: semResposta.nome })).toContainText("Disponibilidade não informada para as datas solicitadas");
  await expect(cartoes.filter({ hasText: semResposta.nome })).toContainText("0 participações");
  await expect(cartoes.filter({ hasText: v3.nome })).toContainText("Vocal 3: escalada uma vez no mês");
  // Quem tem a participação sem nada a justificar fica com a observação vazia: só nome e contagem
  const textoDoBaterista = await cartoes.filter({ hasText: a.nome }).innerText();
  expect(textoDoBaterista).toMatch(/participaç/);

  // Edição do líder: tirar a pessoa A de todas as escalas do mês muda o relatório, não as limitações
  const { data: escalas } = await c.admin.from("escalas").select("id").eq("ministerio_id", c.ministerioId);
  await c.admin.from("vagas_escala").update({ perfil_id: null }).in("escala_id", escalas!.map((e) => e.id)).eq("perfil_id", a.id);
  await page.reload();
  await expect(cartoes.filter({ hasText: a.nome })).toContainText("0 participações");
  await page.goto(enderecoDasLimitacoes);
  expect(await page.locator("main").innerText()).toBe(textoLimitacoes);
});

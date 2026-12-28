// 036: a função principal vem antes da secundária na geração; a tela de regras só mostra o que muda a geração; e o cartão "Resultado do
// mês" fala do mês que está sendo montado, não do mês do calendário. Só pessoas fictícias.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarConsultaDeTeste, criarLouvorDeTeste, darAptidoes, domingosDoProximoMes } from "./ajuda/louvor";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

test("gerar: a principal entra primeiro e a secundária cobre a data em que ela não pode; o cartão mostra o mês gerado", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  const [a, b] = c.pessoas; // "PessoaA" ganharia o desempate por nome: se entrar na 1ª data, a prioridade não funcionou
  await darAptidoes(c.admin, b.id, [c.funcaoId("Bateria")]);
  const { error } = await c.admin.from("aptidoes").insert({ funcao_id: c.funcaoId("Bateria"), perfil_id: a.id, tipo: "secundaria" });
  if (error) throw error;
  const datas = domingosDoProximoMes().slice(0, 2);
  const { consultaId } = await criarConsultaDeTeste(c.admin, c.ministerioId, "Consulta 036", datas, { [a.id]: "DD", [b.id]: "DI" });

  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/louvor/gerar?consulta=${consultaId}`);
  await page.getByRole("button", { name: "Conferir antes de gerar" }).click();
  await page.getByRole("button", { name: "Gerar escalas" }).click();
  await expect(page.getByText("2 escalas criadas em rascunho.")).toBeVisible();

  const naBateria = async (data: string) => {
    const { data: e } = await c.admin.from("escalas").select("id").eq("ministerio_id", c.ministerioId).eq("data", data).single();
    const { data: v } = await c.admin.from("vagas_escala").select("perfil_id").eq("escala_id", e!.id).eq("rotulo", "Bateria").single();
    return v!.perfil_id as string | null;
  };
  expect(await naBateria(datas[0])).toBe(b.id);
  expect(await naBateria(datas[1])).toBe(a.id);

  // O cartão fala do mês gerado (o próximo), abre nele, e trocar de visão continua nele.
  const [ano, mes] = datas[0].split("-");
  const nomeDoMes = new RegExp(`${MESES[Number(mes) - 1]} de ${ano}`, "i");
  await page.goto(`/ministerios/${c.ministerioId}`);
  const cartao = page.getByRole("link", { name: /Resultado do mês/ });
  await expect(cartao).toContainText(nomeDoMes);
  await cartao.click();
  const nav = page.getByRole("navigation", { name: "Mês do resultado" });
  await expect(nav.getByRole("heading", { level: 2 })).toHaveText(nomeDoMes);
  await page.getByRole("navigation", { name: "Visões do resultado" }).getByRole("link", { name: "Relatório" }).click();
  await expect(page).toHaveURL(new RegExp(`visao=relatorio&mes=${ano}-${mes}`));
  await expect(nav.getByRole("heading", { level: 2 })).toHaveText(nomeDoMes);
});

test("a tela de regras não mostra o que não muda a geração e explica a função principal", async ({ page }) => {
  const c = await criarLouvorDeTeste(1);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras`);
  await expect(page.getByText(/Quem tem a função como principal vem sempre primeiro/)).toBeVisible();
  await expect(page.getByText("Instrumento antes do Áudio")).toHaveCount(0);

  await page.getByRole("button", { name: "Começar a editar" }).click();
  await expect(page.getByRole("heading", { name: "Versão em edição" })).toBeVisible();
  await page.getByRole("link", { name: /Editar regra: Pessoas no Áudio/ }).click();
  await expect(page.getByLabel("Pessoas desejadas")).toBeVisible();
  await expect(page.getByLabel(/Não passar do limite só para a segunda vaga/)).toHaveCount(0);

  // Salvar pela tela preserva o valor que ela não mostra.
  await page.getByLabel("Pessoas no mínimo").fill("2");
  await page.getByRole("button", { name: "Salvar regra" }).click();
  await expect(page.getByText("1 regra alterada")).toBeVisible();
  const { data: v } = await c.admin.from("versoes_regras").select("id").eq("ministerio_id", c.ministerioId).is("numero", null).single();
  const { data: r } = await c.admin.from("regras_ministerio").select("parametros").eq("versao_id", v!.id).eq("codigo", "audio_duas_pessoas").single();
  expect(r!.parametros).toEqual({ variante: "audio", funcao: "Áudio", desejado: 2, minimo: 2, nao_ultrapassar_limite_para_segunda: true });
});

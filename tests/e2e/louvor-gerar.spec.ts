// 037: montar o mês. As datas vêm da consulta; o líder diz (se quiser) quem ministra em cada data e o que vale só neste mês; o resultado é a tabela
// do mês, com o que falta resolver. Montar de novo avisa antes de refazer e nunca mexe na publicada. Só pessoas fictícias.
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarConsultaDeTeste, criarLouvorDeTeste, darAptidoes, domingosDoProximoMes } from "./ajuda/louvor";

const diaMes = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;

async function prepararLouvor() {
  const c = await criarLouvorDeTeste(6);
  const [a, b, d, e, f] = c.pessoas;
  await c.admin.from("dados_pessoais").upsert([a, b, f].map((p) => ({ perfil_id: p.id, sexo: "feminino" })).concat([{ perfil_id: d.id, sexo: "masculino" }]));
  await darAptidoes(c.admin, a.id, [c.funcaoId("Ministro de Louvor")]);
  await darAptidoes(c.admin, b.id, [c.funcaoId("Ministro de Louvor")]);
  await darAptidoes(c.admin, d.id, [c.funcaoId("Vocal")]);
  await darAptidoes(c.admin, e.id, [c.funcaoId("Bateria")]);
  const { error } = await c.admin.from("aptidoes").insert({ funcao_id: c.funcaoId("Bateria"), perfil_id: f.id, tipo: "secundaria" });
  if (error) throw error;
  const domingos = domingosDoProximoMes().slice(0, 3);
  // A pessoa E (Bateria) não pode no 2º domingo; a última não respondeu.
  const consulta = await criarConsultaDeTeste(c.admin, c.ministerioId, `Consulta ${c.sufixo}`, domingos, {
    [a.id]: "DDD", [b.id]: "DDD", [d.id]: "DDD", [e.id]: "DID", [f.id]: "DDD",
  });
  const naVaga = async (data: string, rotulo: string) => {
    const { data: v } = await c.admin.from("vagas_escala").select("perfil_id, escalas!inner(ministerio_id, data)")
      .eq("escalas.ministerio_id", c.ministerioId).eq("escalas.data", data).eq("rotulo", rotulo).single();
    return v!.perfil_id as string | null;
  };
  return { ...c, domingos, consulta, naVaga };
}
const montar = (page: Page, nome = "Montar escala") => page.getByRole("button", { name: nome }).click();

test("monta o mês com ministro por data e combinado do mês; refazer avisa; a publicada não muda", async ({ page }) => {
  test.setTimeout(90_000);
  const c = await prepararLouvor();
  const [a, b, , e] = c.pessoas;
  await entrarCom(page, "lider@teste.local");
  // Sem escala, a aba abre no mês da consulta e diz quem respondeu.
  await page.goto(`/ministerios/${c.ministerioId}`);
  await expect(page.getByText(/ainda não foi montado/)).toBeVisible();
  await expect(page.getByText(/5 de 7 pessoas responderam/)).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: /^Montar / }).click();
  await expect(page.getByRole("heading", { name: /^Montar /, level: 1 })).toBeVisible();

  // Quem ministra: uma data escolhida, o resto fica com o app
  await page.locator(`#ministro-${c.domingos[0]}`).selectOption(b.id);
  await expect(page.locator(`#ministro-${c.domingos[1]}`)).toHaveValue("");
  // Só neste mês: o baterista serve uma vez
  await page.getByRole("button", { name: "Adicionar combinado" }).click();
  const folha = page.getByRole("dialog", { name: "Combinado só deste mês" });
  await folha.getByLabel("Pessoa").selectOption(e.id);
  await folha.getByRole("button", { name: "Adicionar", exact: true }).click();
  await expect(page.getByText(`${e.nome} serve 1 vez`)).toBeVisible();
  await montar(page);

  // O resultado é o próprio mês
  await expect(page).toHaveURL(new RegExp(`/ministerios/${c.ministerioId}\\?mes=${c.domingos[0].slice(0, 7)}$`));
  await expect(page.getByTestId("cultos-do-mes").getByRole("listitem")).toHaveCount(3);
  await expect(page.getByRole("heading", { name: "Para você resolver" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Participações no mês" })).toBeVisible();
  expect(await c.naVaga(c.domingos[0], "Ministro de Louvor")).toBe(b.id);
  // Bateria: a principal no 1º domingo; a secundária cobre quando ela não pode ou já serviu o combinado
  expect(await c.naVaga(c.domingos[1], "Bateria")).toBe(c.pessoas[4].id);
  const { data: doBaterista } = await c.admin.from("vagas_escala").select("id, escalas!inner(ministerio_id)").eq("escalas.ministerio_id", c.ministerioId).eq("perfil_id", e.id);
  expect(doBaterista).toHaveLength(1);

  // Montar de novo: tudo volta preenchido e a tela avisa que refaz
  await page.getByRole("link", { name: "Montar de novo" }).click();
  await expect(page.locator(`#ministro-${c.domingos[0]}`)).toHaveValue(b.id);
  await expect(page.getByText(`${e.nome} serve 1 vez`)).toBeVisible();
  await expect(page.getByText(/já há rascunho. Montar de novo refaz/)).toBeVisible();

  // Publicada numa das datas: sai da montagem e não muda
  const { data: publicada } = await c.admin.from("escalas").update({ situacao: "publicada" })
    .eq("ministerio_id", c.ministerioId).eq("data", c.domingos[0]).select("id").single();
  await page.reload();
  await expect(page.getByText(new RegExp(`${diaMes(c.domingos[0])}: já publicada, fica como está`))).toBeVisible();
  await page.locator(`#ministro-${c.domingos[1]}`).selectOption(a.id);
  await montar(page, "Montar de novo");
  await expect(page).toHaveURL(/\?mes=/);
  expect(await c.naVaga(c.domingos[1], "Ministro de Louvor")).toBe(a.id);
  const { data: depois } = await c.admin.from("escalas").select("id, situacao").eq("ministerio_id", c.ministerioId).order("data");
  expect(depois).toHaveLength(3);
  expect(depois![0]).toEqual({ id: publicada!.id, situacao: "publicada" });
});

test("só os nomes de quem ministra, sem as datas: o app distribui; e uma data pode ficar de fora", async ({ page }) => {
  const c = await prepararLouvor();
  const [a, b] = c.pessoas;
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/louvor/gerar?consulta=${c.consulta.consultaId}`);
  await page.getByRole("button", { name: "Tenho só os nomes, sem as datas" }).click();
  await page.locator(`#ministro-${a.id}`).check();
  await page.locator(`#ministro-${b.id}`).check();
  await page.getByText(/^3 datas:/).click();
  await page.locator(`#data-${c.domingos[2]}`).uncheck();
  await montar(page);
  await expect(page).toHaveURL(/\?mes=/);
  const ministros = [await c.naVaga(c.domingos[0], "Ministro de Louvor"), await c.naVaga(c.domingos[1], "Ministro de Louvor")];
  expect(new Set(ministros)).toEqual(new Set([a.id, b.id]));
  const { count } = await c.admin.from("escalas").select("*", { count: "exact", head: true }).eq("ministerio_id", c.ministerioId);
  expect(count).toBe(2);
});

test("sem consulta no mês, a tela leva a perguntar a disponibilidade", async ({ page }) => {
  const c = await criarLouvorDeTeste(1);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}`);
  await expect(page.getByRole("main").getByRole("link", { name: "Perguntar a disponibilidade" })).toHaveAttribute("href", `/ministerios/${c.ministerioId}/disponibilidade/nova`);
});

// 037: o mês do Louvor numa tela. Tocar no nome mostra quem pode entrar e o que a troca desfaz; "Publicar o mês" publica tudo; quem participa vê a versão
// simples, só com o publicado. Só pessoas fictícias.
import { expect, test } from "@playwright/test";
import { entrarCom, sairDoApp } from "./ajuda/login";
import { criarConsultaDeTeste, criarLouvorDeTeste, darAptidoes, domingosDoProximoMes } from "./ajuda/louvor";

async function mesMontado() {
  const c = await criarLouvorDeTeste(4);
  const [a, b, d, e] = c.pessoas;
  await darAptidoes(c.admin, a.id, [c.funcaoId("Bateria")]);
  await darAptidoes(c.admin, b.id, [c.funcaoId("Bateria")]);
  await darAptidoes(c.admin, d.id, [c.funcaoId("Teclado")]);
  await darAptidoes(c.admin, e.id, [c.funcaoId("Bateria")]);
  const domingos = domingosDoProximoMes().slice(0, 2);
  await criarConsultaDeTeste(c.admin, c.ministerioId, `Consulta ${c.sufixo}`, domingos, { [a.id]: "DD", [b.id]: "DD", [d.id]: "DD", [e.id]: "II" });
  const ids: string[] = [];
  for (const data of domingos) {
    const { data: s, error } = await c.admin.from("escalas").insert({ ministerio_id: c.ministerioId, evento: "Culto", data, horario: "19:00" }).select("id").single();
    if (error) throw error;
    ids.push(s.id);
    await c.admin.from("vagas_escala").insert([
      { escala_id: s.id, funcao_id: c.funcaoId("Bateria"), rotulo: "Bateria", perfil_id: a.id, ordem: 1 },
      { escala_id: s.id, funcao_id: c.funcaoId("Teclado"), rotulo: "Teclado", perfil_id: data === domingos[0] ? d.id : null, ordem: 2 },
    ]);
  }
  return { ...c, domingos, ids, url: `/ministerios/${c.ministerioId}?mes=${domingos[0].slice(0, 7)}` };
}

test("trocar pelo nome: quem pode, quem não pode e o aviso do que a troca desfaz", async ({ page }) => {
  const c = await mesMontado();
  const [a, b, d, e] = c.pessoas;
  // D só serve com A: tirar A do 1º domingo desfaz o combinado.
  await c.admin.from("dependencias_pessoas").insert({ ministerio_id: c.ministerioId, dependente_id: d.id, requerida_id: a.id });
  await entrarCom(page, "lider@teste.local");
  await page.goto(c.url);
  const cultos = page.getByTestId("cultos-do-mes");
  await cultos.locator("summary").first().click();
  await cultos.getByRole("button", { name: new RegExp(`^Bateria, .*: ${a.nome}\\. Trocar$`) }).click();
  const folha = page.getByRole("dialog", { name: /^Bateria, / });
  await expect(folha.getByText(`Agora: ${a.nome}`)).toBeVisible();
  await expect(folha.getByRole("button", { name: `Escolher ${b.nome}` })).toBeVisible();
  await expect(folha.getByRole("button", { name: `Escolher ${e.nome}` })).toHaveCount(0);
  await folha.getByText("Ver quem não pode, e por quê").click();
  await expect(folha.getByRole("listitem").filter({ hasText: e.nome })).toBeVisible();
  // O aviso vem antes da escolha, e escolher já é estar ciente dele
  await expect(folha.getByRole("listitem").filter({ hasText: b.nome })).toContainText(d.nome);
  await folha.getByRole("button", { name: `Escolher ${b.nome}` }).click();
  await expect(folha).toBeHidden();
  await expect(cultos.getByRole("button", { name: new RegExp(`^Bateria, .*: ${b.nome}\\. Trocar$`) })).toBeVisible();
  // A pendência aparece em "Para você resolver"
  const resolver = page.locator("section", { has: page.getByRole("heading", { name: "Para você resolver" }) });
  await expect(resolver).toContainText(d.nome);
});

test("publicar o mês; quem participa vê só as escalas publicadas, sem pendências nem botões", async ({ page }) => {
  const c = await mesMontado();
  await entrarCom(page, c.pessoas[1].email);
  await page.goto(c.url);
  await expect(page.getByText(/ainda não foi publicada/)).toBeVisible();

  await sairDoApp(page);
  await entrarCom(page, "lider@teste.local");
  await page.goto(c.url);
  await expect(page.getByText("Só os líderes veem.")).toBeVisible();
  await page.getByRole("button", { name: "Publicar o mês" }).click();
  const folha = page.getByRole("dialog", { name: "Publicar o mês" });
  await expect(folha.getByText(/2 escalas ficam visíveis/)).toBeVisible();
  await expect(folha.getByText("Ainda falta 1 pessoa.", { exact: false })).toBeVisible();
  await folha.getByRole("button", { name: "Publicar agora" }).click();
  await expect(page.getByRole("button", { name: "Publicar o mês" })).toHaveCount(0);
  // Com o mês todo publicado não há o que montar: dali em diante é trocar nome a nome
  await expect(page.getByRole("main").getByRole("link", { name: /^Montar/ })).toHaveCount(0);
  const { count } = await c.admin.from("escalas").select("*", { count: "exact", head: true }).eq("ministerio_id", c.ministerioId).eq("situacao", "publicada");
  expect(count).toBe(2);

  await sairDoApp(page);
  await entrarCom(page, c.pessoas[1].email);
  await page.goto(c.url);
  const cultos = page.getByTestId("cultos-do-mes");
  await expect(cultos.locator("summary")).toHaveCount(2);
  await cultos.locator("summary").first().click();
  await expect(cultos.getByText(c.pessoas[0].nome).first()).toBeVisible();
  await expect(page.getByRole("button", { name: /Trocar$/ })).toHaveCount(0);
  for (const titulo of ["Para você resolver", "Participações no mês"]) await expect(page.getByRole("heading", { name: titulo })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^Montar/ })).toHaveCount(0);
  await expect(cultos.getByText(/^Você:/)).toHaveCount(0);

  // Quem está escalado vê em quais cultos serve sem abrir nenhum
  await sairDoApp(page);
  await entrarCom(page, c.pessoas[2].email);
  await page.goto(c.url);
  await expect(cultos.locator("summary").first()).toContainText("Você: Teclado");
  await expect(cultos.locator("summary").nth(1)).not.toContainText("Você");
});

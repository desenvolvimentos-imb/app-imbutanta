// T044 (História 2 da 005): o líder escolhe a consulta e as datas, confere os avisos, gera as escalas
// em rascunho, vê as vagas em aberto e as limitações; com rascunho existente pede confirmação; com
// escala publicada, a data é pulada; datas de meses diferentes são recusadas. Só pessoas fictícias.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarConsultaDeTeste, criarLouvorDeTeste, darAptidoes, domingosDoProximoMes } from "./ajuda/louvor";

async function prepararLouvor() {
  const c = await criarLouvorDeTeste(5);
  const [a, b, d, e, f] = c.pessoas;
  await c.admin.from("dados_pessoais").upsert([
    { perfil_id: a.id, sexo: "feminino" },
    { perfil_id: b.id, sexo: "feminino" },
    { perfil_id: d.id, sexo: "masculino" },
    { perfil_id: e.id, sexo: "masculino" },
  ]);
  await darAptidoes(c.admin, a.id, [c.funcaoId("Ministro de Louvor"), c.funcaoId("Vocal")]);
  await darAptidoes(c.admin, b.id, [c.funcaoId("Vocal")]);
  await darAptidoes(c.admin, d.id, [c.funcaoId("Vocal")]);
  await darAptidoes(c.admin, e.id, [c.funcaoId("Bateria")]);
  void f;
  const domingos = domingosDoProximoMes().slice(0, 3);
  const consulta = await criarConsultaDeTeste(c.admin, c.ministerioId, `Consulta ${c.sufixo}`, domingos, {
    [a.id]: "DDD", [b.id]: "DDD", [d.id]: "DDD", [e.id]: "DID", // a pessoa E (Bateria) não pode no 2º domingo; a F não respondeu
  });
  return { ...c, domingos, consulta };
}

test("gera as escalas em rascunho, mostra vagas em aberto e limitações; pede confirmação para substituir; pula a publicada", async ({ page }) => {
  const c = await prepararLouvor();
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}`);
  await page.getByRole("button", { name: "Nova escala" }).click();
  await page.getByRole("link", { name: /Gerar a partir da disponibilidade/ }).click();
  // 027: a consulta aberta mais recente já vem escolhida
  await expect(page).toHaveURL(new RegExp(`consulta=${c.consulta.consultaId}`));

  // Passo 1 e 2: as 3 datas vêm marcadas; evento e horário com os padrões
  for (const d of c.domingos) await expect(page.locator(`#data-${d}`)).toBeChecked();
  await expect(page.locator("#evento")).toHaveValue("Culto");
  await expect(page.locator("#horario")).toHaveValue("19:00");

  // Conferir: avisos sem bloquear
  await page.getByRole("button", { name: "Conferir antes de gerar" }).click();
  await expect(page.getByRole("heading", { name: /Conferir antes de gerar/ })).toBeVisible();
  // (a pessoa F e o próprio líder, que também participa, não responderam)
  await expect(page.getByText(/2 pessoas ainda não responderam/)).toBeVisible();
  await expect(page.getByText(/consulta ainda está aberta/)).toBeVisible();

  // Gerar
  await page.getByRole("button", { name: "Gerar escalas" }).click();
  await expect(page.getByText("3 escalas criadas em rascunho.")).toBeVisible();
  await expect(page.getByLabel("vaga em aberto").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Revisar e editar esta escala" })).toHaveCount(3);
  // Bateria: a única pessoa apta está indisponível no 2º domingo (e não é chamada de "indisponível")
  await expect(page.getByText(/Bateria:.*nenhuma pessoa apta e disponível/)).toBeVisible();
  const { data: rascunhos } = await c.admin.from("escalas").select("id, vagas_escala(id)")
    .eq("ministerio_id", c.ministerioId).eq("situacao", "rascunho");
  expect(rascunhos).toHaveLength(3);
  expect((rascunhos![0].vagas_escala as unknown[]).length).toBe(11);
  const idsAntigos = rascunhos!.map((r) => r.id).sort();

  // Gerar de novo: pede confirmação antes de substituir os rascunhos
  await page.goto(`/ministerios/${c.ministerioId}/louvor/gerar?consulta=${c.consulta.consultaId}`);
  await page.getByRole("button", { name: "Conferir antes de gerar" }).click();
  await expect(page.getByText(/já têm escala em rascunho/)).toBeVisible();
  await page.getByRole("button", { name: "Gerar escalas" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Confirme a substituição" })).toBeVisible();
  await page.getByLabel(/Substituir os rascunhos existentes/).check();
  await page.getByRole("button", { name: "Gerar escalas" }).click();
  await expect(page.getByText("3 escalas criadas em rascunho.")).toBeVisible();
  const { data: novos } = await c.admin.from("escalas").select("id").eq("ministerio_id", c.ministerioId).eq("situacao", "rascunho");
  expect(novos).toHaveLength(3);
  expect(novos!.map((r) => r.id).sort()).not.toEqual(idsAntigos);

  // Escala publicada numa das datas: é pulada e nunca muda
  const { data: publicada } = await c.admin.from("escalas").update({ situacao: "publicada" })
    .eq("ministerio_id", c.ministerioId).eq("data", c.domingos[0]).select("id, evento").single();
  await page.goto(`/ministerios/${c.ministerioId}/louvor/gerar?consulta=${c.consulta.consultaId}`);
  await page.getByRole("button", { name: "Conferir antes de gerar" }).click();
  await expect(page.getByText(/já tem escala publicada e será pulada/)).toBeVisible();
  await page.getByLabel(/Substituir os rascunhos existentes/).check();
  await page.getByRole("button", { name: "Gerar escalas" }).click();
  await expect(page.getByText("2 escalas criadas em rascunho.")).toBeVisible();
  await expect(page.getByText(/já tem escala publicada e foi pulada/)).toBeVisible();
  const { data: depois } = await c.admin.from("escalas").select("situacao").eq("id", publicada!.id).single();
  expect(depois!.situacao).toBe("publicada");
});

test("datas de meses diferentes são recusadas", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  const domingos = domingosDoProximoMes();
  const ultimo = domingos[domingos.length - 1];
  const primeiroDoOutroMes = new Date(`${ultimo}T12:00:00Z`);
  primeiroDoOutroMes.setUTCDate(primeiroDoOutroMes.getUTCDate() + 7);
  const outraData = primeiroDoOutroMes.toISOString().slice(0, 10);
  const consulta = await criarConsultaDeTeste(c.admin, c.ministerioId, `Dois meses ${c.sufixo}`, [ultimo, outraData], {});

  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/louvor/gerar?consulta=${consulta.consultaId}`);
  await page.getByRole("button", { name: "Conferir antes de gerar" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "mesmo mês" })).toBeVisible();
  await page.locator(`#data-${outraData}`).uncheck();
  await page.getByRole("button", { name: "Conferir antes de gerar" }).click();
  await expect(page.getByRole("heading", { name: /Conferir antes de gerar/ })).toBeVisible();
});

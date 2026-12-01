// T081 (História 4 da 005): ministros do mês (com divergência de quantidade) e restrições do mês, que
// valem só para o mês e voltam preenchidas só ao gerar de novo o MESMO mês. Só pessoas fictícias.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarConsultaDeTeste, criarLouvorDeTeste, darAptidoes, domingosDoProximoMes } from "./ajuda/louvor";

test("ministros com divergência de quantidade, restrição do mês aplicada e pré-preenchimento só do mesmo mês", async ({ page }) => {
  const c = await criarLouvorDeTeste(5);
  const [a, b, d, e, f] = c.pessoas;
  await c.admin.from("sexos_participantes").insert([
    { ministerio_id: c.ministerioId, perfil_id: a.id, sexo: "feminino" },
    { ministerio_id: c.ministerioId, perfil_id: b.id, sexo: "feminino" },
    { ministerio_id: c.ministerioId, perfil_id: d.id, sexo: "feminino" },
    { ministerio_id: c.ministerioId, perfil_id: e.id, sexo: "masculino" },
    { ministerio_id: c.ministerioId, perfil_id: f.id, sexo: "masculino" },
  ]);
  await darAptidoes(c.admin, a.id, [c.funcaoId("Ministro de Louvor")]);
  await darAptidoes(c.admin, b.id, [c.funcaoId("Ministro de Louvor")]);
  await darAptidoes(c.admin, d.id, [c.funcaoId("Ministro de Louvor")]);
  await darAptidoes(c.admin, e.id, [c.funcaoId("Bateria")]);
  await darAptidoes(c.admin, f.id, [c.funcaoId("Vocal")]);
  const domingos = domingosDoProximoMes().slice(0, 3);
  const consulta = await criarConsultaDeTeste(c.admin, c.ministerioId, `Consulta ${c.sufixo}`, domingos, {
    [a.id]: "DDD", [b.id]: "DDD", [d.id]: "DDD", [e.id]: "DDD", [f.id]: "DDD",
  });
  const url = `/ministerios/${c.ministerioId}/louvor/gerar?consulta=${consulta.consultaId}`;

  await entrarCom(page, "lider@teste.local");
  await page.goto(url);

  // ===== Ministros: 1 nome para 3 datas mostra a divergência e bloqueia =====
  await page.locator("#ministro-pessoa").selectOption(a.id);
  await page.getByRole("button", { name: "Adicionar ministro" }).click();
  // (o próprio formulário já mostra a divergência, antes de qualquer envio)
  await expect(page.getByRole("alert").filter({ hasText: "1 nome para 3 datas" })).toBeVisible();
  await page.getByRole("button", { name: "Conferir antes de gerar" }).click();
  // (espera a resposta do servidor, que lista os erros do pedido e recria os campos)
  // (a mensagem do cliente também é um alerta; só a lista de erros vem do servidor)
  await expect(page.locator('div[role="alert"] ul li').first()).toContainText("1 nome para 3 datas");
  await expect(page.getByRole("heading", { name: /Conferir antes de gerar/ })).toHaveCount(0);

  // Ajustar para 3 nomes
  await page.locator("#ministro-pessoa").selectOption(b.id);
  await page.getByRole("button", { name: "Adicionar ministro" }).click();
  await page.locator("#ministro-pessoa").selectOption(d.id);
  await page.getByRole("button", { name: "Adicionar ministro" }).click();
  await expect(page.getByRole("status").filter({ hasText: "3 nomes para 3 datas." })).toBeVisible();

  // ===== Restrição do mês: o baterista toca em no máximo 1 data =====
  await page.locator("#restricao-tipo").selectOption("limite_participacoes");
  await page.locator("#restricao-pessoa").selectOption(e.id);
  await page.locator("#restricao-limite-preferido").fill("1");
  await page.locator("#restricao-limite-maximo").fill("1");
  await page.getByRole("button", { name: "Adicionar restrição" }).click();
  await expect(page.getByText(/limite de 1 participação, aceitando até 1/)).toBeVisible();
  await expect(page.getByText(/Vale somente para este mês/)).toBeVisible();

  await page.getByRole("button", { name: "Conferir antes de gerar" }).click();
  await expect(page.getByRole("heading", { name: /Conferir antes de gerar/ })).toBeVisible();
  await page.getByRole("button", { name: "Gerar escalas" }).click();
  await expect(page.getByText("3 escalas criadas em rascunho.")).toBeVisible();
  await expect(page.getByText(/Bateria:.*limite máximo/).first()).toBeVisible();

  // Conferência no banco: 3 ministros diferentes e o baterista em 1 data só
  const { data: vagas } = await c.admin.from("vagas_escala").select("rotulo, perfil_id, escalas!inner(ministerio_id)")
    .eq("escalas.ministerio_id", c.ministerioId);
  const ministros = vagas!.filter((v) => v.rotulo === "Ministro de Louvor").map((v) => v.perfil_id);
  expect(new Set(ministros)).toEqual(new Set([a.id, b.id, d.id]));
  expect(vagas!.filter((v) => v.rotulo === "Bateria" && v.perfil_id === e.id)).toHaveLength(1);

  // ===== Gerar de novo o MESMO mês: ministros e restrições voltam preenchidos =====
  await page.goto(url);
  await expect(page.getByText("3 nomes para 3 datas.")).toBeVisible();
  await expect(page.getByText(/limite de 1 participação, aceitando até 1/)).toBeVisible();

  // ===== Outro mês: nada é reaproveitado =====
  const outrosDomingos = domingosDoProximoMes(2).slice(0, 2);
  const outra = await criarConsultaDeTeste(c.admin, c.ministerioId, `Outro mês ${c.sufixo}`, outrosDomingos, { [a.id]: "DD" });
  await page.goto(`/ministerios/${c.ministerioId}/louvor/gerar?consulta=${outra.consultaId}`);
  await expect(page.getByText(/nomes para|nome para/)).toHaveCount(0);
  await expect(page.getByText(/limite de 1 participação/)).toHaveCount(0);
  const { data: restricoes } = await c.admin.from("restricoes_mes").select("mes").eq("ministerio_id", c.ministerioId);
  expect(new Set(restricoes!.map((r) => r.mes)).size).toBe(1); // só o mês gerado
});

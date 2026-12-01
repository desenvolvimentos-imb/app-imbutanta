// T103 (História 6 da 005): a conferência mostra a dependência quebrada por uma edição; a segunda
// participação de pessoa de Vocal 3 avisa e, se o líder continuar, vira "exceção feita pelo líder"
// (conferência, relatório e escala); corrigir faz o item sumir. Só pessoas fictícias.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarLouvorDeTeste, darAptidoes, domingosDoProximoMes } from "./ajuda/louvor";

test("dependência quebrada na conferência; limite de Vocal 3 vira exceção do líder e some ao corrigir", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  const [a, b] = c.pessoas;
  await darAptidoes(c.admin, a.id, [c.funcaoId("Vocal 3"), c.funcaoId("Áudio")]);
  await darAptidoes(c.admin, b.id, [c.funcaoId("Bateria")]);
  await c.admin.from("sexos_participantes").insert([
    { ministerio_id: c.ministerioId, perfil_id: a.id, sexo: "feminino" },
    { ministerio_id: c.ministerioId, perfil_id: b.id, sexo: "masculino" },
  ]);
  const [d1, d2] = domingosDoProximoMes();
  const mes = d1.slice(0, 7);

  // Escalas (rascunho): D1 com A em Vocal 3; D2 com B na Bateria
  const { data: e1 } = await c.admin.from("escalas").insert({ ministerio_id: c.ministerioId, evento: "Culto", data: d1, horario: "19:00" }).select("id").single();
  const { data: e2 } = await c.admin.from("escalas").insert({ ministerio_id: c.ministerioId, evento: "Culto", data: d2, horario: "19:00" }).select("id").single();
  await c.admin.from("vagas_escala").insert([
    { escala_id: e1!.id, funcao_id: c.funcaoId("Vocal 3"), rotulo: "Vocal 3", perfil_id: a.id, ordem: 1 },
    { escala_id: e2!.id, funcao_id: c.funcaoId("Bateria"), rotulo: "Bateria", perfil_id: b.id, ordem: 1 },
  ]);

  await entrarCom(page, "lider@teste.local");
  const urlConferencia = `/ministerios/${c.ministerioId}/louvor/conferencia?mes=${mes}`;
  await page.goto(urlConferencia);
  await expect(page.getByText(/Sem pendências/).first()).toBeVisible();

  // A dependência (B só com A) é cadastrada: B está escalada em D2 sem A → problema, com a data
  await c.admin.from("dependencias_pessoas").insert({ ministerio_id: c.ministerioId, dependente_id: b.id, requerida_id: a.id });
  await page.reload();
  await expect(page.getByText(/Com pendências/).first()).toBeVisible();
  await expect(page.getByText(new RegExp(`${b.nome} está escalada\\(o\\) em ${d2.slice(8)}/${d2.slice(5, 7)} sem ${a.nome}, de quem depende`))).toBeVisible();

  // Edição: A entra no Áudio da D2 → resolve a dependência, mas é a 2ª participação de Vocal 3 no mês
  await page.goto(`/ministerios/${c.ministerioId}/escalas/${e2!.id}`);
  const nova = page.getByRole("region", { name: "Adicionar vaga" });
  await nova.getByLabel("Função").selectOption({ label: "Áudio" });
  await nova.getByLabel("Rótulo (opcional)").fill("Áudio 1");
  await nova.getByLabel("Pessoa").selectOption({ label: a.nome });
  await nova.getByRole("button", { name: "Adicionar vaga" }).click();
  const aviso = page.getByRole("alert").filter({ hasText: "Atenção" });
  await expect(aviso).toContainText(`${a.nome} tem Vocal 3 como função e já foi escalada neste mês`);
  await expect(aviso).toContainText("exceção feita por você");
  await aviso.getByRole("button", { name: "Continuar mesmo assim" }).click();
  await expect(page.getByText("Vaga salva.").first()).toBeVisible();
  await expect(page.getByText("Exceção do líder")).toBeVisible(); // o selo ao lado da pessoa

  // Conferência e relatório: exceção feita pelo líder; situação "com exceções do líder"
  await page.goto(urlConferencia);
  await expect(page.getByText(/Com exceções do líder/).first()).toBeVisible();
  await expect(page.getByText(/exceção feita pelo líder/).first()).toBeVisible();
  await page.goto(`/ministerios/${c.ministerioId}/louvor/relatorio?mes=${mes}`);
  await expect(page.locator("ul.md\\:hidden > li").filter({ hasText: a.nome })).toContainText("exceção feita pelo líder");

  // Corrigir (tirar a ultrapassagem): o item some; a dependência volta a ser o problema
  await c.admin.from("vagas_escala").update({ perfil_id: null }).eq("escala_id", e2!.id).eq("rotulo", "Áudio 1");
  await page.goto(urlConferencia);
  await expect(page.getByText(/de quem depende/)).toBeVisible();
  await expect(page.getByText(/Vocal 3\) está na 2ª participação/)).toHaveCount(0);
  await expect(page.getByText(/Com pendências/).first()).toBeVisible();

  // Sem a dependência, volta a "sem pendências" (o registro de exceção ficou inerte)
  await c.admin.from("dependencias_pessoas").delete().eq("ministerio_id", c.ministerioId);
  await page.reload();
  await expect(page.getByText(/Sem pendências/).first()).toBeVisible();
  // Vagas em aberto aparecem à parte, sem mudar a situação
  await expect(page.getByRole("heading", { name: /Vagas em aberto/ })).toBeVisible();
});

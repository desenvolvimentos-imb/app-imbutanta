// 024, história 5: eventos que se repetem. Criar semanal, ver o total de datas, editar "só esta" sem mexer nos outros dias e cancelar com escopo.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { dataEmDias } from "./apoio/agenda";

let m: MatrizEstudos;
test.beforeAll(async () => {
  m = await montarMatrizEstudos();
});
test.afterEach(async () => {
  await clienteAdmin().from("eventos").delete().like("titulo", "Evento de teste UI%");
});

async function criarSemanal(page: import("@playwright/test").Page, titulo: string, semanas = 6) {
  await page.goto("/agenda/gerenciar/novo");
  await page.getByLabel("Ministério").selectOption("igreja");
  await page.getByLabel("Título").fill(titulo);
  await page.getByLabel("Data", { exact: true }).fill(dataEmDias(7));
  await page.getByLabel("Início").fill("19:00");
  await page.getByLabel("Repete", { exact: true }).selectOption("semanal");
  await page.getByLabel("Repete até").fill(dataEmDias(7 + 7 * (semanas - 1)));
  return semanas;
}

test("a data final é obrigatória e o total de datas aparece na tela", async ({ page }) => {
  await entrarCom(page, m.atores.ADM.email);
  const semanas = await criarSemanal(page, "Evento de teste UI semanal", 6);
  await expect(page.getByText(`Serão ${semanas} datas (máximo 60).`)).toBeVisible();
  await page.getByLabel("Repete até").fill("");
  await page.getByRole("button", { name: "Salvar evento" }).click();
  await expect(page.getByText("Escolha até quando o evento se repete.")).toBeVisible();
});

test("'Só esta ocorrência' não mexe nos outros dias; cancelar também pergunta o escopo", async ({ page }) => {
  await entrarCom(page, m.atores.ADM.email);
  await criarSemanal(page, "Evento de teste UI série", 4);
  await page.getByRole("button", { name: "Salvar evento" }).click();
  await expect(page).toHaveURL(/alerta=criado/);
  await expect(page.getByText("Toda semana")).toBeVisible();

  await page.getByRole("link", { name: "Editar" }).click();
  await page.getByLabel("Só esta ocorrência").check();
  await page.getByLabel("Início").fill("20:30");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page).toHaveURL(/alerta=editado/);
  const admin = clienteAdmin();
  const { data: ev } = await admin.from("eventos").select("id").eq("titulo", "Evento de teste UI série").single();
  const { data: ocs } = await admin.from("ocorrencias_evento").select("data, hora_inicio").eq("evento_id", ev!.id).order("data");
  expect(ocs).toHaveLength(4);
  expect(ocs!.filter((o) => o.hora_inicio?.startsWith("20:30"))).toHaveLength(1);
  expect(ocs!.filter((o) => o.hora_inicio?.startsWith("19:00"))).toHaveLength(3);

  await page.getByRole("button", { name: "Cancelar evento" }).click();
  await expect(page.getByText("Para quais datas?")).toBeVisible();
  await page.getByRole("button", { name: "Confirmar cancelamento" }).click();
  await expect(page.getByText("Evento cancelado.")).toBeVisible();
  const { data: depois } = await admin.from("ocorrencias_evento").select("cancelada").eq("evento_id", ev!.id);
  expect(depois!.filter((o) => o.cancelada)).toHaveLength(1);
});

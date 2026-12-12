// 024, história 8: "Avisar a igreja" (padrão: ninguém é avisado), o sino de quem pode ver e a categoria "Agenda" nas preferências. Pessoas FICTÍCIAS, criadas aqui.
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias } from "./ajuda/navegacao";
import { dataEmDias } from "./apoio/agenda";

test.afterEach(async () => {
  await clienteAdmin().from("eventos").delete().like("titulo", "Evento de teste UI%");
});

async function criar(page: Page, titulo: string, avisar: boolean) {
  await page.goto("/agenda/gerenciar/novo");
  await page.getByLabel("Ministério").selectOption("igreja");
  await page.getByLabel("Título").fill(titulo);
  await page.getByLabel("Data", { exact: true }).fill(dataEmDias(6));
  await page.getByLabel("Início").fill("19:00");
  if (avisar) await page.getByRole("checkbox", { name: "Avisar a igreja" }).check();
  await page.getByRole("button", { name: "Salvar evento" }).click();
  await expect(page).toHaveURL(/aviso=criado/);
}

test("sem marcar ninguém é avisado; marcando, quem pode ver recebe e quem salvou não", async ({ page, browser }) => {
  const admin = await criarPessoaSemPendencias("AvisoAdm");
  await clienteAdmin().from("perfis").update({ papel: "administrador" }).eq("id", admin.id);
  const membro = await criarPessoaSemPendencias("AvisoMembro");

  await entrarCom(page, admin.email);
  await criar(page, "Evento de teste UI sem aviso", false);
  const outra = await browser.newPage();
  await entrarCom(outra, membro.email);
  await expect(outra.getByRole("link", { name: "Avisos, nenhum não lido" })).toBeVisible();

  await criar(page, "Evento de teste UI com aviso", true);
  await outra.reload();
  await expect(outra.getByRole("link", { name: "Avisos, 1 não lido" })).toBeVisible();
  await outra.goto("/avisos");
  await expect(outra.getByText(/Novo evento na agenda: Evento de teste UI com aviso/)).toBeVisible();
  // Quem salvou não recebe aviso do que fez.
  const { count } = await clienteAdmin().from("avisos").select("*", { count: "exact", head: true }).eq("perfil_id", admin.id).eq("categoria", "agenda");
  expect(count).toBe(0);
  await outra.close();
});

test("as preferências mostram 'Agenda' só dentro do app, sem notificação no celular", async ({ page }) => {
  const p = await criarPessoaSemPendencias("AvisoPref");
  await entrarCom(page, p.email);
  await page.goto("/conta/avisos");
  const linha = page.getByRole("listitem").filter({ has: page.getByRole("heading", { level: 2, name: "Agenda", exact: true }) });
  await expect(linha.getByRole("radio", { name: "Só dentro do app", exact: true })).toBeChecked();
  await expect(linha.getByRole("radio", { name: "Dentro do app e notificação no celular", exact: true })).not.toBeChecked();
});

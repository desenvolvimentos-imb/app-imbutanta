// Feature 017, quando o acesso muda (RF-021 a RF-023): arquivar tira da lista e do resumo e a conclusão volta ao desarquivar. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
});

test("estudo arquivado sai do resumo e da lista; ao voltar, a conclusão continua valendo", async ({ page }) => {
  await entrarCom(page, m.atores.NM.email);
  await page.goto(`/estudos/${m.estudos.G2}`);
  await page.getByTestId("botao-conclusao").click();
  await expect(page.getByTestId("estado-conclusao")).toBeVisible();
  await page.goto("/estudos/meu-progresso");
  await expect(page.getByTestId("resumo-progresso")).toContainText("1 de");

  const admin = clienteAdmin();
  await admin.from("estudos").update({ situacao: "arquivado" }).eq("id", m.estudos.G2);
  await page.goto("/estudos/meu-progresso");
  // Sem nenhum estudo disponível, o app explica em vez de mostrar "0 de 0" (RF-014).
  await expect(page.getByTestId("resumo-progresso")).toContainText("Ainda não há estudos disponíveis");
  await expect(page.getByTestId("resumo-progresso")).not.toContainText("0 de 0");
  await page.goto("/estudos/meu-progresso");
  await expect(page.getByText(m.titulos.G2)).toHaveCount(0);

  await admin.from("estudos").update({ situacao: "publicado" }).eq("id", m.estudos.G2);
  await page.goto("/estudos/meu-progresso");
  await expect(page.getByTestId("resumo-progresso")).toContainText("1 de");
});

test("quem sai do ministério deixa de ver e de contar o estudo exclusivo", async ({ page }) => {
  await entrarCom(page, m.atores.REB.email);
  await page.goto(`/estudos/${m.estudos.X2}`);
  await page.getByTestId("botao-conclusao").click();
  await expect(page.getByTestId("estado-conclusao")).toBeVisible();
  await page.goto("/estudos/meu-progresso");
  await expect(page.getByText(m.titulos.X2).first()).toBeVisible();

  const admin = clienteAdmin();
  const { data: part } = await admin.from("participacoes_ministerio").select("*").eq("ministerio_id", m.ministerios.X.id).eq("perfil_id", m.atores.REB.id);
  await admin.from("participacoes_ministerio").delete().eq("ministerio_id", m.ministerios.X.id).eq("perfil_id", m.atores.REB.id);
  await page.goto("/estudos/meu-progresso");
  await expect(page.getByText(m.titulos.X2)).toHaveCount(0);

  if (part?.length) await admin.from("participacoes_ministerio").insert(part);
  await page.goto("/estudos/meu-progresso");
  await expect(page.getByText(m.titulos.X2).first()).toBeVisible();
});

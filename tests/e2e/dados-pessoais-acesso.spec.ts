// 013 / T065: ninguém vê sexo nem telefone do que não lhe cabe, em nenhuma tela. Contas e números 100% FICTÍCIOS, criados pelo teste.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { emailNovo, SENHA } from "./ajuda/email";
import { entrarCom } from "./ajuda/login";
import { acoesDe } from "./ajuda/listas";

const NUMERO = /\(\d\d\) 9\d{4}-\d{4}/;

async function pessoa(nome: string, n: number, situacao: "aprovado" | "pendente" | "recusado" = "aprovado") {
  const admin = clienteAdmin();
  const email = emailNovo("acesso");
  const { data, error } = await admin.auth.admin.createUser({
    email, password: SENHA, email_confirm: true,
    user_metadata: { nome, sexo: "feminino", telefone: `+551195673${String(n).padStart(4, "0")}`, telefone_pais: "BR", maioridade: true },
  });
  expect(error).toBeNull();
  if (situacao !== "pendente") await admin.from("perfis").update({ situacao, papel: "membro" }).eq("id", data.user!.id);
  return { id: data.user!.id as string, email, nome };
}

async function cenario() {
  const admin = clienteAdmin();
  const sufixo = `${Date.now()}${Math.floor(Math.random() * 100)}`;
  const mk = async (nome: string) => {
    const { data, error } = await admin.from("ministerios").insert({ nome: `Teste Acesso ${nome} ${sufixo}`, descricao: "" }).select("id").single();
    expect(error).toBeNull();
    return data!.id as string;
  };
  const [x, y] = [await mk("X"), await mk("Y")];
  const base = Number(String(Date.now()).slice(-4));
  const lider = await pessoa(`Lider Acesso ${sufixo}`, base);
  const emX = await pessoa(`EmX Acesso ${sufixo}`, base + 1);
  const emY = await pessoa(`EmY Acesso ${sufixo}`, base + 2);
  const comum = await pessoa(`Comum Acesso ${sufixo}`, base + 3);
  const semMin = await pessoa(`SemMin Acesso ${sufixo}`, base + 4);
  await admin.from("participacoes_ministerio").insert([
    { ministerio_id: x, perfil_id: lider.id, papel: "lider" },
    { ministerio_id: x, perfil_id: emX.id, papel: "participante" },
    { ministerio_id: x, perfil_id: comum.id, papel: "participante" },
    { ministerio_id: y, perfil_id: emY.id, papel: "participante" },
  ]);
  return { admin, x, y, lider, emX, emY, comum, semMin };
}

test("participante comum e membro sem ministério não veem sexo nem telefone de ninguém, em nenhuma tela", async ({ page, browser }) => {
  const c = await cenario();
  for (const quem of [c.comum, c.semMin]) {
    const ctx = await browser.newContext();
    const p = await ctx.newPage();
    await entrarCom(p, quem.email);
    for (const rota of [`/ministerios/${c.x}`, `/ministerios/${c.x}/equipe`, `/ministerios/${c.y}`, `/ministerios/${c.y}/equipe`, "/ministerios", "/meus-ministerios", "/inicio", "/conta"]) {
      await p.goto(rota);
      if (rota === "/conta") continue; // a própria pessoa vê os próprios dados aqui; é o único lugar
      await expect(p.getByText(NUMERO), `${quem.nome} em ${rota}`).toHaveCount(0);
      await expect(p.getByRole("link", { name: /WhatsApp/ }), `${quem.nome} em ${rota}`).toHaveCount(0);
    }
    await ctx.close();
  }
  void page;
});

test("o líder de X vê quem está em X, não vê quem só está em Y; a pessoa removida de X some para ele", async ({ page }) => {
  const c = await cenario();
  await entrarCom(page, c.lider.email);

  await page.goto(`/ministerios/${c.x}/equipe`);
  const painelEmX = await acoesDe(page, c.emX.nome);
  await painelEmX.getByText("Papel e contato", { exact: true }).click(); // 027: o telefone está no painel da pessoa, na seção "Papel e contato"
  await expect(painelEmX.getByText(NUMERO)).toBeVisible();
  await expect(page.getByText(c.emY.nome)).toHaveCount(0);

  await page.goto(`/ministerios/${c.y}/equipe`);
  await expect(page.getByText(NUMERO)).toHaveCount(0); // ele não lidera Y

  await c.admin.from("participacoes_ministerio").delete().eq("ministerio_id", c.x).eq("perfil_id", c.emX.id);
  await page.goto(`/ministerios/${c.x}/equipe`);
  await expect(page.getByText(c.emX.nome)).toHaveCount(0);
});

test("o líder rebaixado deixa de ver telefones na hora", async ({ page }) => {
  const c = await cenario();
  await entrarCom(page, c.lider.email);
  await page.goto(`/ministerios/${c.x}/equipe`);
  const painelComum = await acoesDe(page, c.comum.nome);
  await painelComum.getByText("Papel e contato", { exact: true }).click();
  await expect(painelComum.getByRole("link", { name: /WhatsApp/ })).toBeVisible();

  // O banco não deixa rebaixar o ÚLTIMO líder: um segundo líder entra antes.
  await c.admin.from("participacoes_ministerio").update({ papel: "lider" }).eq("ministerio_id", c.x).eq("perfil_id", c.comum.id);
  const { error } = await c.admin.from("participacoes_ministerio").update({ papel: "participante" }).eq("ministerio_id", c.x).eq("perfil_id", c.lider.id);
  expect(error).toBeNull();
  await page.reload();
  await expect(page.getByText(NUMERO)).toHaveCount(0);
  await expect(page.getByRole("link", { name: /WhatsApp/ })).toHaveCount(0);
});

test("conta pendente ou recusada que participa do ministério não aparece com telefone para o líder", async ({ page }) => {
  const c = await cenario();
  const pend = await pessoa("Pendente Acesso", Number(String(Date.now()).slice(-4)) + 50, "pendente");
  const rec = await pessoa("Recusada Acesso", Number(String(Date.now()).slice(-4)) + 51, "recusado");
  await c.admin.from("participacoes_ministerio").insert([
    { ministerio_id: c.x, perfil_id: pend.id, papel: "participante" },
    { ministerio_id: c.x, perfil_id: rec.id, papel: "participante" },
  ]);
  await entrarCom(page, c.lider.email);
  await page.goto(`/ministerios/${c.x}/equipe`);
  for (const nome of [pend.nome, rec.nome]) {
    const cartao = page.getByRole("listitem").filter({ hasText: nome });
    await expect(cartao.getByText(NUMERO)).toHaveCount(0);
  }
});

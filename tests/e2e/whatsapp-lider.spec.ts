// 013 / História 7: quem decide vê o telefone e abre a conversa no WhatsApp, só onde precisa. Usa as contas FICTÍCIAS do seed.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { emailNovo, SENHA } from "./ajuda/email";
import { entrarCom } from "./ajuda/login";
import { abrirSecao, acoesDe, buscarUsuario, fecharFolha, visivel } from "./ajuda/listas";

const LOUVOR = "22222222-2222-2222-2222-222222222201";
const RECEPCAO = "22222222-2222-2222-2222-222222222202";

// Marta (seed) é participante do Louvor, com o telefone fictício +55 11 95673-0103.
const TELEFONE_MARTA = "(11) 95673-0103";
const LINK_MARTA = "https://wa.me/5511956730103";

async function participanteComNumeroDePortugal(nome: string) {
  const admin = clienteAdmin();
  const { data, error } = await admin.auth.admin.createUser({
    email: emailNovo("pt"), password: SENHA, email_confirm: true,
    user_metadata: { nome, sexo: "masculino", telefone: "+351912345678", telefone_pais: "PT", maioridade: true },
  });
  expect(error).toBeNull();
  await admin.from("perfis").update({ situacao: "aprovado", papel: "membro" }).eq("id", data.user!.id);
  await admin.from("participacoes_ministerio").insert({ ministerio_id: LOUVOR, perfil_id: data.user!.id, papel: "participante" });
}

test("o líder vê o telefone formatado e o link do WhatsApp (brasileiro e internacional) dos participantes do ministério que lidera", async ({ page }) => {
  await participanteComNumeroDePortugal("Pessoa Portuguesa Teste");
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${LOUVOR}/equipe`);

  // O telefone e o botão do WhatsApp ficam no painel da pessoa (a folha "Ações de …"), no celular e no computador (a tabela só tem o ícone).
  const cartaoMarta = await abrirSecao(await acoesDe(page, "Marta Membro"), "Papel e contato");
  await expect(cartaoMarta.getByText(TELEFONE_MARTA)).toBeVisible();
  const linkMarta = cartaoMarta.getByRole("link", { name: /Abrir conversa no WhatsApp com Marta Membro/ });
  await expect(linkMarta).toHaveAttribute("href", LINK_MARTA);
  await expect(linkMarta).toHaveAttribute("target", "_blank");
  await expect(linkMarta).toHaveAttribute("rel", /noopener/);

  await fecharFolha(page);
  await page.getByLabel("Buscar na equipe").fill("Pessoa Portuguesa Teste");
  const cartaoPt = await abrirSecao(await acoesDe(page, "Pessoa Portuguesa Teste"), "Papel e contato");
  await expect(cartaoPt.getByText("+351 912 345 678")).toBeVisible();
  await expect(cartaoPt.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute("href", "https://wa.me/351912345678");
});

test("o administrador vê na lista de qualquer ministério e no cartão em Usuários", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  await page.goto(`/ministerios/${LOUVOR}/equipe`);
  await expect((await abrirSecao(await acoesDe(page, "Marta Membro"), "Papel e contato")).getByText(TELEFONE_MARTA)).toBeVisible();

  await page.goto("/usuarios");
  await buscarUsuario(page, "Marta Membro");
  const cartao = await acoesDe(page, "Marta Membro");
  await expect(cartao.getByText(TELEFONE_MARTA)).toBeVisible();
  await expect(cartao.getByText(/Sexo:/)).toBeVisible();
  const link = cartao.getByRole("link", { name: /WhatsApp/ });
  await expect(link).toHaveAttribute("href", LINK_MARTA);
  // 028: na tabela do computador o contato é só um ícone; no painel (e no celular) o botão com texto continua.
  await expect(link).toContainText("Abrir conversa no WhatsApp");
});

test("o participante comum não vê telefone nem a ação; o telefone não aparece em listas gerais", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await page.goto(`/ministerios/${LOUVOR}/equipe`);
  await expect(visivel(page.getByText("Pessoa 01")).first()).toBeVisible(); // a lista de colegas aparece (nome e papel)
  await expect(page.getByText(/\(\d\d\) 9\d{4}-\d{4}/)).toHaveCount(0);
  await expect(page.getByRole("link", { name: /WhatsApp/ })).toHaveCount(0);

  for (const rota of ["/inicio", "/ministerios", "/meus-ministerios", "/minhas-escalas"]) {
    await page.goto(rota);
    await expect(page.getByText(/\(\d\d\) 9\d{4}-\d{4}/)).toHaveCount(0);
    await expect(page.getByRole("link", { name: /WhatsApp/ })).toHaveCount(0);
  }
});

test("o líder não vê telefone de quem só está em outro ministério", async ({ page }) => {
  // Lucas lidera Louvor e Teatro, não a Recepção: nessa página ele é só um visitante e não recebe nada.
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${RECEPCAO}`);
  await expect(page.getByRole("link", { name: /WhatsApp/ })).toHaveCount(0);
  await expect(page.getByText(/\(\d\d\) 9\d{4}-\d{4}/)).toHaveCount(0);
});

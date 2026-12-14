// 028 (história 7, RF-015 e RF-016): em Usuários a linha mostra só nome, e-mail, papel, telefone e "Ações"; papel e acesso ficam no painel,
// onde o nome aparece só no título, os botões têm a frase inteira (sem corte a 320 px) e o nome acessível continua completo. Celular e
// computador. Só abre painéis (nada é alterado); as pessoas são do seed ou criadas aqui.
import { expect, test, type Locator } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { DADOS_META } from "./ajuda/dados-pessoais";
import { emailNovo, SENHA } from "./ajuda/email";
import { abrirFolhaDe, buscarUsuario, linhaDe } from "./ajuda/listas";
import { entrarCom } from "./ajuda/login";
import { semRolagemHorizontal } from "./ajuda/navegacao";

const TAMANHOS = [
  { rotulo: "celular (320 px)", width: 320, height: 700 },
  { rotulo: "computador (1280 px)", width: 1280, height: 800 },
] as const;

const MARTA = "Marta Membro"; // seed: aprovada, com telefone

/** Cria uma pessoa fictícia com a situação pedida. */
async function criarPessoa(prefixo: string, situacao: "recusado" | "acesso_removido") {
  const nome = `${prefixo} ${Date.now()}${Math.floor(Math.random() * 100)}`;
  const admin = clienteAdmin();
  const { data, error } = await admin.auth.admin.createUser({
    email: emailNovo("painel"),
    password: SENHA,
    email_confirm: true,
    user_metadata: { ...DADOS_META, nome },
  });
  if (error) throw error;
  await admin.from("perfis").update({ situacao, papel: "membro" }).eq("id", data.user.id);
  return nome;
}

/** O botão não corta o texto: tudo cabe sem reticências e sem passar da folha. */
async function textoInteiro(botao: Locator, frase: string) {
  await expect(botao).toBeVisible();
  await expect(botao).toHaveText(frase);
  const medidas = await botao.evaluate((el) => {
    const css = getComputedStyle(el);
    const folha = el.closest("dialog")!.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { cortado: el.scrollWidth > el.clientWidth + 1, reticencias: css.textOverflow === "ellipsis", foraDaFolha: r.right > folha.right + 1 || r.left < folha.left - 1 };
  });
  expect(medidas.cortado, `"${frase}" cortado`).toBe(false);
  expect(medidas.reticencias, `"${frase}" com reticências`).toBe(false);
  expect(medidas.foraDaFolha, `"${frase}" fora da folha`).toBe(false);
}

for (const tamanho of TAMANHOS) {
  test.describe(tamanho.rotulo, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: tamanho.width, height: tamanho.height });
      await entrarCom(page, "admin@teste.local");
      await page.goto("/usuarios");
    });

    test("a linha não tem controles de papel nem de acesso; 'Ações' abre a folha", async ({ page }) => {
      await buscarUsuario(page, MARTA);
      const linha = linhaDe(page, MARTA);
      await expect(linha).toBeVisible();
      await expect(linha.getByRole("combobox")).toHaveCount(0);
      await expect(linha.getByRole("button", { name: /Alterar papel|Remover acesso|Restaurar acesso|Reaprovar/ })).toHaveCount(0);
      await expect(linha).toContainText("@teste.local"); // o e-mail continua na linha
      await expect(linha).toContainText("Membro"); // e o papel, como etiqueta

      await linha.getByRole("button", { name: `Ações de ${MARTA}` }).click();
      await expect(page.getByRole("dialog", { name: MARTA })).toBeVisible();
      await semRolagemHorizontal(page, `usuários com a folha aberta, ${tamanho.rotulo}`);
    });

    test("no painel o nome aparece só no título; rótulos visíveis sem o nome e nomes acessíveis completos", async ({ page }) => {
      await buscarUsuario(page, MARTA);
      const painel = await abrirFolhaDe(page, MARTA);
      await expect(painel.getByText(MARTA)).toHaveCount(1); // só o título (o e-mail não leva o nome)

      await expect(painel.locator("label", { hasText: "Papel" })).toHaveText("Papel");
      const alterar = painel.getByRole("button", { name: `Alterar papel de ${MARTA}`, exact: true });
      await expect(alterar).toHaveText("Alterar papel");
      const remover = painel.getByRole("button", { name: `Remover acesso de ${MARTA}`, exact: true });
      await textoInteiro(remover, "Remover acesso");
      await textoInteiro(alterar, "Alterar papel");
      // O campo continua localizável pelo nome completo.
      await expect(painel.getByLabel(`Papel de ${MARTA}`, { exact: true })).toBeVisible();
    });

    test("'Restaurar acesso' (acesso removido) e 'Reaprovar' (recusado) com a frase inteira e nome acessível completo", async ({ page }) => {
      const removida = await criarPessoa("Removida Painel", "acesso_removido");
      const recusada = await criarPessoa("Recusada Painel", "recusado");
      await page.reload();

      await buscarUsuario(page, removida);
      const painelRemovida = await abrirFolhaDe(page, removida);
      await expect(painelRemovida.getByText(removida)).toHaveCount(1);
      await textoInteiro(painelRemovida.getByRole("button", { name: `Restaurar acesso de ${removida}`, exact: true }), "Restaurar acesso");
      await page.keyboard.press("Escape");

      await buscarUsuario(page, recusada);
      const painelRecusada = await abrirFolhaDe(page, recusada);
      await expect(painelRecusada.getByText(recusada)).toHaveCount(1);
      await textoInteiro(painelRecusada.getByRole("button", { name: `Reaprovar ${recusada}`, exact: true }), "Reaprovar");
    });
  });
}

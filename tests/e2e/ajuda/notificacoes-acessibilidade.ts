// Ajudas dos testes de acessibilidade das notificações (015): pessoa com notificações novas, lidos e resolvidos, e verificações de teclado e foco.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { clienteAdmin } from "./admin";
import { criarPessoaSemPendencias } from "./navegacao";

/** Pessoa com uma notificação nova, um lido e um resolvido. */
export async function pessoaComNotificacoes(prefixo: string) {
  const pessoa = await criarPessoaSemPendencias(prefixo);
  const agora = new Date().toISOString();
  const { error } = await clienteAdmin().from("notificacoes").insert([
    { perfil_id: pessoa.id, categoria: "informativos", tipo: "informativo_novo", dados: { titulo: "Informativo novo" }, link: "/informativos", chave: `a11y:novo:${pessoa.id}`, criado_em: agora },
    { perfil_id: pessoa.id, categoria: "informativos", tipo: "informativo_novo", dados: { titulo: "Informativo lido" }, link: "/informativos", chave: `a11y:lido:${pessoa.id}`, criado_em: agora, lido_em: agora },
    { perfil_id: pessoa.id, categoria: "escalas_trocas", tipo: "escala_incluida", dados: { evento: "Culto de teste" }, link: "/minhas-escalas", chave: `a11y:res:${pessoa.id}`, criado_em: agora, resolvido_em: agora },
  ]);
  if (error) throw error;
  return pessoa;
}

export async function semViolacoes(page: Page, descricao: string) {
  const violacoes = (await new AxeBuilder({ page }).analyze()).violations;
  expect(violacoes, `${descricao}: ${JSON.stringify(violacoes.map((v) => v.id))}`).toEqual([]);
}

/** Aperta Tab até o foco chegar num elemento cujo nome acessível (ou texto) casa com `nome`; falha se passar de `maximo` toques. */
export async function tabAte(page: Page, nome: RegExp, maximo = 40) {
  for (let i = 0; i < maximo; i += 1) {
    await page.keyboard.press("Tab");
    const atual = await page.evaluate(() => {
      const e = document.activeElement as HTMLElement | null;
      if (!e) return "";
      return (e.getAttribute("aria-label") ?? e.innerText ?? e.textContent ?? "").trim();
    });
    if (nome.test(atual)) return;
  }
  throw new Error(`O foco do teclado não chegou a ${nome} em ${maximo} toques de Tab`);
}

/** O elemento com foco mostra um contorno visível (não só mudança de cor). */
export async function focoVisivel(page: Page) {
  const contorno = await page.evaluate(() => {
    const e = document.activeElement as HTMLElement;
    const c = getComputedStyle(e);
    return { estilo: c.outlineStyle, largura: parseFloat(c.outlineWidth) };
  });
  expect(contorno.estilo).not.toBe("none");
  expect(contorno.largura).toBeGreaterThanOrEqual(2);
}

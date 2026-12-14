// 015: notificações no aparelho ponta a ponta. O navegador não tem como mostrar um pedido de autorização de verdade aqui; por isso um script de inicialização simula
// `PushManager`, `Notification` e o service worker, e o servidor usa o envio falso (NOTIFICACOES_ENVIADOR_DE_TESTE, só no Playwright). Pessoas e aparelhos FICTÍCIOS.
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { abrirMenuDaPessoa, criarPessoaSemPendencias, semRolagemHorizontal } from "./ajuda/navegacao";

type Simulacao = { suporte: boolean; permissao: NotificationPermission; resposta: NotificationPermission; id: string; assinado?: boolean };

/** Simula o navegador: `window.__push.pedidos` conta quantas vezes o sistema foi chamado para pedir autorização. */
async function simular(page: Page, s: Simulacao) {
  await page.addInitScript((c) => {
    const w = window as unknown as Record<string, unknown>;
    const estado = { pedidos: 0, permissao: c.permissao, assinatura: null as unknown };
    w.__push = estado;
    if (!c.suporte) {
      delete w.PushManager;
      delete w.Notification;
      return;
    }
    const endpoint = `https://push.teste.local/${c.id}`;
    const nova = () => ({ endpoint, toJSON: () => ({ endpoint, keys: { p256dh: `P-${c.id}`, auth: `A-${c.id}` } }), unsubscribe: async () => ((estado.assinatura = null), true) });
    if (c.assinado) estado.assinatura = nova();
    class FalsoPushManager {}
    w.PushManager = FalsoPushManager;
    w.Notification = {
      get permission() {
        return estado.permissao;
      },
      requestPermission: async () => {
        estado.pedidos += 1;
        estado.permissao = c.resposta;
        return c.resposta;
      },
    };
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: {
        ready: Promise.resolve({
          pushManager: { getSubscription: async () => estado.assinatura, subscribe: async () => ((estado.assinatura = nova()), estado.assinatura) },
        }),
        register: async () => undefined,
        getRegistration: async () => ({}),
      },
    });
  }, s);
}

const pedidos = (page: Page) => page.evaluate(() => (window as unknown as { __push: { pedidos: number } }).__push.pedidos);
const idUnico = (p: string) => `${p}-${Date.now()}${Math.floor(Math.random() * 1000)}`;
const ativar = (page: Page) => page.getByRole("button", { name: "Ativar notificações neste aparelho" });

test("abrir telas nunca pede autorização; a explicação vem antes do botão", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("AvAp1");
  await simular(page, { suporte: true, permissao: "default", resposta: "granted", id: idUnico("a") });
  await entrarCom(page, pessoa.email);
  await page.goto("/inicio");
  await page.goto("/conta/notificacoes");
  await page.goto("/notificacoes");
  await page.goto("/conta/notificacoes");
  await expect(ativar(page)).toBeVisible();
  await expect(page.getByText(/Ela diz só o assunto; os detalhes ficam no app/)).toBeVisible();
  expect(await pedidos(page)).toBe(0);
  await semRolagemHorizontal(page, "/conta/notificacoes com aparelho pronto");
});

test("ativar só depois do toque: o aparelho aparece com nome e data, e pode ser removido", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("AvAp2");
  await simular(page, { suporte: true, permissao: "default", resposta: "granted", id: idUnico("b") });
  await entrarCom(page, pessoa.email);
  await page.goto("/conta/notificacoes");
  expect(await pedidos(page)).toBe(0);
  await ativar(page).click();
  await expect(page.getByText("Notificações ativadas neste aparelho.")).toBeVisible();
  expect(await pedidos(page)).toBe(1);
  const item = page.getByRole("listitem").filter({ hasText: "Android, Chrome" });
  await expect(item).toBeVisible();
  await expect(item).toContainText(/Ativado em \d{2}\/\d{2}\/\d{4}/);
  await expect(item).toContainText("Ativo");
  // A notificação no celular passa a valer.
  await expect(page.getByRole("radio", { name: "Dentro do app e notificação no celular", exact: true }).first()).toBeEnabled();
  // Nada técnico na página.
  expect(await page.content()).not.toMatch(/push\.teste\.local|P-b-|A-b-/);
  await item.getByRole("button", { name: /Remover o aparelho/ }).click();
  await expect(page.getByText("Você ainda não ativou notificações em nenhum aparelho.")).toBeVisible();
  await expect(ativar(page)).toBeVisible();
});

test("autorização negada: mostra como liberar e não oferece o botão", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("AvAp3");
  await simular(page, { suporte: true, permissao: "denied", resposta: "denied", id: idUnico("c") });
  await entrarCom(page, pessoa.email);
  await page.goto("/conta/notificacoes");
  await expect(page.getByText(/As notificações estão bloqueadas neste aparelho/)).toBeVisible();
  await expect(page.getByText(/Ajustes, procure este app/)).toBeVisible();
  await expect(ativar(page)).toHaveCount(0);
});

test("navegador sem suporte: informa com clareza e não mostra ação que não funciona", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("AvAp4");
  await simular(page, { suporte: false, permissao: "default", resposta: "granted", id: "x" });
  await entrarCom(page, pessoa.email);
  await page.goto("/conta/notificacoes");
  await expect(page.getByText(/não consegue receber notificações fora do app/)).toBeVisible();
  await expect(ativar(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Enviar notificação de teste/ })).toHaveCount(0);
});

test.describe("iPhone no navegador", () => {
  test.use({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" });
  test("leva ao guia de instalação (025) em vez de repetir os passos, sem botão de ativar", async ({ page }) => {
    const pessoa = await criarPessoaSemPendencias("AvAp5");
    await simular(page, { suporte: false, permissao: "default", resposta: "granted", id: "x" });
    await entrarCom(page, pessoa.email);
    await page.goto("/conta/notificacoes");
    await expect(page.getByText(/só funcionam com o app instalado na tela inicial/)).toBeVisible();
    await expect(page.getByText("Escolha \"Adicionar à Tela de Início\".")).toHaveCount(0);
    await expect(ativar(page)).toHaveCount(0);
    await page.getByRole("link", { name: "Ver como instalar" }).click();
    await expect(page).toHaveURL(/\/instalar$/);
    await expect(page.getByRole("heading", { name: "Instalar no iPhone, pelo Safari" })).toBeVisible();
  });
});

test("notificação de teste: enviado, e o segundo seguido pede para esperar; não cria notificação", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("AvAp6");
  await simular(page, { suporte: true, permissao: "default", resposta: "granted", id: idUnico("d") });
  await entrarCom(page, pessoa.email);
  await page.goto("/conta/notificacoes");
  await ativar(page).click();
  const teste = page.getByRole("button", { name: "Enviar notificação de teste" });
  await teste.click();
  await expect(page.getByText("Enviamos uma notificação de teste. Pode demorar alguns segundos.")).toBeVisible();
  await teste.click();
  await expect(page.getByText("Espere um minuto para enviar outro teste.")).toBeVisible();
  const { count } = await clienteAdmin().from("notificacoes").select("id", { count: "exact", head: true }).eq("perfil_id", pessoa.id);
  expect(count).toBe(0);
});

test("quem já tem cinco aparelhos é avisado para remover um, em vez de ver um botão que falha", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("AvAp7");
  const admin = clienteAdmin();
  const linhas = [1, 2, 3, 4, 5].map((n) => ({ perfil_id: pessoa.id, nome: `Aparelho ${n}`, endpoint: `https://push.teste.local/${idUnico(`cheio${n}`)}`, chave_p256dh: "p", chave_auth: "a" }));
  expect((await admin.from("aparelhos_notificacao").insert(linhas)).error).toBeNull();
  await simular(page, { suporte: true, permissao: "default", resposta: "granted", id: idUnico("e") });
  await entrarCom(page, pessoa.email);
  await page.goto("/conta/notificacoes");
  await expect(page.getByText("Você já tem 5 aparelhos. Remova um para ativar este.")).toBeVisible();
  await expect(ativar(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Remover o aparelho Aparelho 1" }).click();
  await expect(ativar(page)).toBeVisible();
});

test("o convite da tela inicial: dispensável, volta só depois de 30 dias e 'Não quero' o encerra; nunca pede autorização", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("AvAp8");
  await simular(page, { suporte: true, permissao: "default", resposta: "granted", id: idUnico("f") });
  await entrarCom(page, pessoa.email);
  await page.goto("/inicio");
  const convite = page.getByRole("heading", { level: 2, name: "Receba suas notificações na tela do aparelho" });
  await expect(convite).toBeVisible();
  expect(await pedidos(page)).toBe(0);
  // Há também o cartão de instalação do app (025), com botões de nome parecido: aqui só vale o cartão das notificações.
  const cartaoNotificacoes = page.getByRole("region", { name: "Receba suas notificações na tela do aparelho" });
  await cartaoNotificacoes.getByRole("button", { name: "Agora não" }).click();
  await expect(convite).toHaveCount(0);
  await page.reload();
  await expect(convite).toHaveCount(0);
  // Passados 30 dias (ajustados no banco), o convite volta.
  const admin = clienteAdmin();
  await admin.from("configuracoes_notificacao").update({ convite_dispensado_em: new Date(Date.now() - 31 * 86_400_000).toISOString() }).eq("perfil_id", pessoa.id);
  await page.reload();
  await expect(convite).toBeVisible();
  await page.getByRole("link", { name: "Ver como ativar" }).click();
  await expect(page).toHaveURL(/\/conta\/notificacoes$/);
  expect(await pedidos(page)).toBe(0);
  await page.goto("/inicio");
  await cartaoNotificacoes.getByRole("button", { name: "Não quero" }).click();
  await expect(convite).toHaveCount(0);
  await admin.from("configuracoes_notificacao").update({ convite_dispensado_em: null }).eq("perfil_id", pessoa.id);
  await page.reload();
  await expect(convite).toHaveCount(0);
});

test("sair da conta remove o aparelho em que a pessoa está", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("AvAp9");
  await simular(page, { suporte: true, permissao: "default", resposta: "granted", id: idUnico("g") });
  await entrarCom(page, pessoa.email);
  await page.goto("/conta/notificacoes");
  await ativar(page).click();
  await expect(page.getByText("Notificações ativadas neste aparelho.")).toBeVisible();
  const admin = clienteAdmin();
  expect((await admin.from("aparelhos_notificacao").select("id").eq("perfil_id", pessoa.id)).data).toHaveLength(1);
  await abrirMenuDaPessoa(page);
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar/);
  await expect.poll(async () => ((await admin.from("aparelhos_notificacao").select("id").eq("perfil_id", pessoa.id)).data ?? []).length).toBe(0);
});

// 015: notificações no aparelho em tela de computador: ativar, ver o aparelho com nome do navegador e sistema, e acessibilidade (axe).
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias, semRolagemHorizontal } from "./ajuda/navegacao";

test("computador: ativa as notificações, mostra o aparelho e atende ao WCAG AA", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("AvApPC");
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    const estado = { permissao: "default" as NotificationPermission, assinatura: null as unknown };
    const endpoint = `https://push.teste.local/pc-${Date.now()}`;
    const nova = () => ({ endpoint, toJSON: () => ({ endpoint, keys: { p256dh: "P", auth: "A" } }), unsubscribe: async () => ((estado.assinatura = null), true) });
    w.PushManager = class {};
    w.Notification = {
      get permission() {
        return estado.permissao;
      },
      requestPermission: async () => ((estado.permissao = "granted"), "granted"),
    };
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: { ready: Promise.resolve({ pushManager: { getSubscription: async () => estado.assinatura, subscribe: async () => ((estado.assinatura = nova()), estado.assinatura) } }), register: async () => undefined },
    });
  });
  await entrarCom(page, pessoa.email);
  await page.goto("/conta/notificacoes");
  await page.getByRole("button", { name: "Ativar notificações neste aparelho" }).click();
  await expect(page.getByText("Notificações ativadas neste aparelho.")).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: /Chrome no (Windows|Mac|Linux)/ })).toBeVisible();
  await semRolagemHorizontal(page, "/conta/notificacoes (computador)");
  const violacoes = (await new AxeBuilder({ page }).analyze()).violations;
  expect(violacoes, JSON.stringify(violacoes.map((v) => v.id))).toEqual([]);
});

// 024, história 3: detalhe do evento, descrição só com texto e links, .ics e a resposta igual para evento proibido e inexistente.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias } from "./ajuda/navegacao";
import { criarEventoDeTeste, dataEmDias } from "./apoio/agenda";

test("o detalhe mostra os campos, o link https clicável e o <script> como texto", async ({ page }) => {
  const e = await criarEventoDeTeste({
    titulo: "Evento de teste detalhe",
    data: dataEmDias(3),
    tipo: "estudo",
    local: "Sala 3",
    descricao: "Leia https://exemplo.teste.local/estudo antes. <script>alert(1)</script>",
  });
  try {
    await clienteAdmin().from("eventos").update({ editado_em: new Date().toISOString() }).eq("id", e.eventoId);
    const pessoa = await criarPessoaSemPendencias("Detalhe");
    await entrarCom(page, pessoa.email);
    await page.goto(`/agenda/${e.ocorrenciaId}`);
    await expect(page.getByRole("heading", { level: 1, name: "Evento de teste detalhe" })).toBeVisible();
    await expect(page.getByText("Sala 3")).toBeVisible();
    await expect(page.getByText("Estudo", { exact: false }).first()).toBeVisible();
    await expect(page.getByText(/Editado em/)).toBeVisible();
    const link = page.getByRole("link", { name: "https://exemplo.teste.local/estudo" });
    await expect(link).toHaveAttribute("rel", /noopener/);
    await expect(page.getByTestId("descricao-do-evento")).toContainText("<script>alert(1)</script>");
    const pedido = await page.request.get(`/agenda/${e.ocorrenciaId}/evento.ics`);
    expect(pedido.status()).toBe(200);
    expect(pedido.headers()["content-type"]).toContain("text/calendar");
    const corpo = await pedido.text();
    expect(corpo).toContain("BEGIN:VEVENT");
    expect(corpo).toContain("Evento de teste detalhe");
    expect(corpo).not.toContain("METHOD");
  } finally {
    await e.limpar();
  }
});

test("evento só da liderança e evento inexistente dão a mesma resposta (404), na página e no .ics", async ({ page }) => {
  const e = await criarEventoDeTeste({ titulo: "Evento de teste proibido", data: dataEmDias(3), soLideranca: true });
  try {
    const pessoa = await criarPessoaSemPendencias("Proibido");
    await entrarCom(page, pessoa.email);
    const inexistente = "00000000-0000-4000-8000-000000000000";
    for (const sufixo of ["", "/evento.ics"]) {
      const a = await page.request.get(`/agenda/${e.ocorrenciaId}${sufixo}`);
      const b = await page.request.get(`/agenda/${inexistente}${sufixo}`);
      expect(a.status()).toBe(404);
      expect(b.status()).toBe(404);
      expect(a.headers()["content-type"]).toBe(b.headers()["content-type"]);
    }
  } finally {
    await e.limpar();
  }
});

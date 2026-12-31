// 027 (história 6): os endereços antigos do ministério levam à tela equivalente; para quem não gere, o destino responde "não encontrado".
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { ID_LUCAS } from "./ajuda/disponibilidade";
import { criarLouvorDeTeste } from "./ajuda/louvor";
import { entrarCom } from "./ajuda/login";

const ID_MARTA = "11111111-1111-1111-1111-111111111103"; // membro@teste.local (seed)

const DESTINOS: [string, RegExp][] = [
  ["escalas", /\/ministerios\/[^/]+$/],
  ["funcoes", /\/equipe$/],
  ["louvor", /\/ministerios\/[^/]+$/],
  ["louvor/cadastros", /\/equipe$/],
  ["louvor/conferencia", /\/ministerios\/[^/]+$/],
  ["louvor/relatorio", /\/resultado$/],
  ["louvor/limitacoes", /\/ministerios\/[^/]+$/],
  // 037: as telas das regras viraram frases nos Ajustes
  ...["", "/nova", "/testar", "/publicar", "/exportar", "/importar", "/editar/limite_mensal"].map((r): [string, RegExp] => [`louvor/regras${r}`, /\/ajustes$/]),
];

test("líder: cada endereço antigo chega à tela nova, sem erro", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  for (const [antigo, esperado] of DESTINOS) {
    const resposta = await page.goto(`/ministerios/${c.ministerioId}/${antigo}`);
    expect(resposta?.status(), antigo).toBe(200);
    expect(page.url(), antigo).toMatch(esperado);
  }
  // A query passa junto
  await page.goto(`/ministerios/${c.ministerioId}/escalas?passadas=1`);
  expect(page.url()).toContain("passadas=1");
  await page.goto(`/ministerios/${c.ministerioId}/louvor/relatorio?mes=2026-01`);
  expect(page.url()).toContain("mes=2026-01");
});

test("participante: endereço antigo de gestão responde não encontrado; os outros levam ao que ele pode ler", async ({ page }) => {
  const admin = clienteAdmin();
  const { data: m } = await admin.from("ministerios").insert({ nome: `Teste Redir ${Date.now()}`, descricao: "" }).select("id").single();
  await admin.from("participacoes_ministerio").insert([
    { ministerio_id: m!.id, perfil_id: ID_LUCAS, papel: "lider" },
    { ministerio_id: m!.id, perfil_id: ID_MARTA, papel: "participante" },
  ]);
  await entrarCom(page, "membro@teste.local");
  for (const antigo of ["louvor/cadastros", "louvor/conferencia", "louvor/relatorio", "louvor/limitacoes"]) {
    const status = (await page.goto(`/ministerios/${m!.id}/${antigo}`))?.status();
    // o relatório vai para as Participações (só gestão); os demais, para telas que o participante pode ler
    expect(antigo === "louvor/relatorio" ? [404] : [200], antigo).toContain(status);
  }
});

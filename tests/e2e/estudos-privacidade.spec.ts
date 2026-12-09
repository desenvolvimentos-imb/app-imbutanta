// T062 (E22, CS-006 e CS-010): ler um estudo NÃO gera nenhum contato do aparelho com o YouTube antes do toque; depois do toque, o
// único pedido novo é o do player do vídeo escolhido; nenhum script de terceiros; nenhum "registro de leitura". Só dados fictícios.
import { expect, test, type Page, type Request } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarEstudoDireto, limparEstudos } from "./ajuda/estudos";
import { criarMinisterio, criarPessoa, vincular, type Pessoa } from "./ajuda/informativos";
import { requisicoesAoYoutubeFalso, restaurarVideosFalsos, VIDEO } from "./ajuda/youtube";

const sufixo = `${Date.now()}`.slice(-8);
const HOSTS_PROIBIDOS = /(^|\.)(youtube\.com|youtube-nocookie\.com|ytimg\.com|googlevideo\.com|google\.com|googleapis\.com|gstatic\.com|doubleclick\.net)$/i;
let px: Pessoa;
let estudoId: string;

test.beforeAll(async () => {
  await limparEstudos();
  px = await criarPessoa("PxPriv", sufixo);
  const X = await criarMinisterio(`Ministério X Privacidade ${sufixo}`);
  await vincular(px.id, X.id, "participante");
  const { id } = await criarEstudoDireto({
    escopo: X.id,
    titulo: `Estudo de privacidade ${sufixo}`,
    estado: "publicado",
    blocos: [
      { tipo: "texto", texto: "Texto do estudo." },
      { tipo: "video", videoId: VIDEO.OK1, videoTitulo: "Vídeo um", comPrevia: true },
      { tipo: "video", videoId: VIDEO.OK2, videoTitulo: "Vídeo dois", comPrevia: true },
      { tipo: "video", videoId: VIDEO.OK3, videoTitulo: "Vídeo três", comPrevia: true },
    ],
  });
  estudoId = id;
});

test.beforeEach(async () => {
  await restaurarVideosFalsos();
});

function escutar(page: Page) {
  const pedidos: Request[] = [];
  page.on("request", (r) => pedidos.push(r));
  const aoYoutube = () => pedidos.filter((r) => ehDoYoutube(r));
  return { pedidos, aoYoutube };
}
function ehDoYoutube(r: Request) {
  try {
    return HOSTS_PROIBIDOS.test(new URL(r.url()).hostname);
  } catch {
    return false;
  }
}

test("ler a lista e o estudo com 3 vídeos, sem tocar, não faz NENHUM pedido ao YouTube nem ao Google", async ({ page }) => {
  await entrarCom(page, px.email);
  const { pedidos, aoYoutube } = escutar(page);
  await page.goto("/estudos");
  await expect(page.getByRole("link", { name: new RegExp(`Estudo de privacidade ${sufixo}`) })).toBeVisible();
  await page.goto(`/estudos/${estudoId}`);
  await expect(page.getByTestId("bloco-video")).toHaveCount(3);
  await page.waitForLoadState("networkidle");
  expect(aoYoutube().map((r) => r.url())).toEqual([]);

  // nenhum script de terceiros
  const scripts = pedidos.filter((r) => r.resourceType() === "script").map((r) => new URL(r.url()).origin);
  expect(new Set(scripts)).toEqual(new Set([new URL(page.url()).origin]));
  // nenhum "registro de leitura": abrir o estudo não dispara nenhum POST
  const aberturaPosts = pedidos.filter((r) => r.method() === "POST");
  expect(aberturaPosts.map((r) => r.url())).toEqual([]);
  // e o servidor do app também não consultou o YouTube só por abrir o estudo
  expect(await requisicoesAoYoutubeFalso()).toEqual([]);
});

test("depois do toque, o ÚNICO pedido novo ao YouTube é o do player do vídeo escolhido", async ({ page }) => {
  await page.route(/https:\/\/www\.youtube-nocookie\.com\/.*/, (rota) =>
    rota.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><p>player falso</p>" }),
  );
  await entrarCom(page, px.email);
  await page.goto(`/estudos/${estudoId}`);
  await page.waitForLoadState("networkidle");
  const { aoYoutube } = escutar(page);
  await page.getByTestId("bloco-video").filter({ hasText: "Vídeo dois" }).getByRole("button", { name: /^Assistir/ }).click();
  await expect(page.locator("iframe")).toHaveCount(1);
  await expect.poll(() => aoYoutube().length).toBeGreaterThan(0);
  // Espera os pedidos ao YouTube ESTABILIZAREM (a mesma contagem em duas leituras seguidas): qualquer pedido extra já teria aparecido.
  let anterior = -1;
  await expect
    .poll(() => { const agora = aoYoutube().length; const estavel = agora === anterior; anterior = agora; return estavel; }, { intervals: [500], timeout: 8000 })
    .toBe(true);
  const urls = aoYoutube().map((r) => r.url());
  expect(urls).toHaveLength(1);
  expect(urls[0]).toContain(`youtube-nocookie.com/embed/${VIDEO.OK2}`);
  // quem conferiu a disponibilidade foi o servidor do app (uma consulta), não o aparelho
  const consultas = (await requisicoesAoYoutubeFalso()).filter((p) => p.caminho.startsWith("/oembed"));
  expect(consultas).toHaveLength(1);
});

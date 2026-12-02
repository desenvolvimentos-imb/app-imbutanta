// T074 (CS-007): com 200 informativos publicados (metade com imagem), a lista fica utilizável em até 3 s,
// "Mostrar mais" traz os seguintes e o trecho não carrega o texto inteiro. O orçamento é FOLGADO de propósito
// (o computador local e o CI variam); a medição real vai para a descrição do PR. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarPessoa, jpegMinimo, limparInformativos, type Pessoa } from "./ajuda/informativos";

const TOTAL = 200;
const sufixo = `${Date.now()}`.slice(-8);
let nm: Pessoa;

test.beforeAll(async () => {
  test.setTimeout(120_000);
  await limparInformativos();
  nm = await criarPessoa("Nm", sufixo);
  const admin = clienteAdmin();
  const texto = `Texto longo de teste. ${"Frase fictícia para encher o texto. ".repeat(80)}`; // ~2.8 mil caracteres
  const linhas = Array.from({ length: TOTAL }, (_, i) => ({
    titulo: `Aviso de desempenho ${String(i + 1).padStart(3, "0")} ${sufixo}`,
    texto,
    situacao: "publicado",
    publicado_em: new Date(Date.now() - (i + 1) * 3600_000).toISOString(),
    imagem_alt: i % 2 === 0 ? `Descrição fictícia ${i + 1}` : null,
    imagem_versao: i % 2 === 0 ? new Date().toISOString() : null,
  }));
  const { data, error } = await admin.from("informativos").insert(linhas).select("id, imagem_alt");
  if (error) throw error;
  const jpeg = `\\x${jpegMinimo().toString("hex")}`;
  const comImagem = (data ?? []).filter((l) => l.imagem_alt).map((l) => ({ informativo_id: l.id, leitura: jpeg, miniatura: jpeg }));
  const { error: erroImagens } = await admin.from("imagens_informativo").insert(comImagem);
  if (erroImagens) throw erroImagens;
});

test("a lista abre em até 3 s com 20 itens, 'Mostrar mais' traz os seguintes e o trecho é curto", async ({ page }) => {
  await entrarCom(page, nm.email);
  const itens = page.getByRole("link", { name: new RegExp(`Aviso de desempenho .* ${sufixo}`) });

  const inicio = Date.now();
  await page.goto("/informativos");
  await expect(itens).toHaveCount(20);
  const ms = Date.now() - inicio;
  console.log(`[informativos] lista com ${TOTAL} publicados: 20 itens em ${ms} ms`);
  expect(ms).toBeLessThanOrEqual(3000);

  // o trecho não traz o texto inteiro (~2,8 mil caracteres): cada item tem bem menos
  const textos = await itens.allInnerTexts();
  expect(Math.max(...textos.map((t) => t.length))).toBeLessThan(700);

  await page.getByRole("link", { name: "Mostrar mais" }).click();
  await expect(itens).toHaveCount(40);
  await expect(page.getByRole("link", { name: new RegExp(`Aviso de desempenho 021 ${sufixo}`) })).toBeVisible();
});

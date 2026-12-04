// T052 (E20): a gravação do conteúdo do estudo é ATÔMICA também com DUAS sessões reais ao mesmo tempo. Duas gravações
// simultâneas de `salvar_estudo` no mesmo estudo, com blocos e fotos diferentes, deixam o conteúdo INTEIRO de uma delas
// (nunca blocos de uma e fotos da outra); `salvar_estudo` junto de `publicar_estudo` deixa um estado válido; duas
// publicações simultâneas: uma vence e a outra recebe `transicao_invalida`. Só dados fictícios.
import { randomUUID } from "node:crypto";
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { clienteAdmin } from "../e2e/ajuda/admin";
import { criarPessoa, jpegMinimo, SENHA, type Pessoa } from "../e2e/ajuda/informativos";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
const RODADAS = 5;
const HEX_JPEG = `\\x${jpegMinimo().toString("hex")}`;

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

async function entrar(pessoa: Pessoa, url: string, anon: string): Promise<SupabaseClient> {
  const cliente = createClient(url, anon, opcoes);
  const { error } = await cliente.auth.signInWithPassword({ email: pessoa.email, password: SENHA });
  if (error) throw error;
  return cliente;
}

describe("estudos: gravação e publicação com duas sessões ao mesmo tempo", () => {
  const cfg = configLocal();
  const admin = clienteAdmin();
  const sufixo = `${Date.now()}`.slice(-8);
  let A: SupabaseClient, B: SupabaseClient;

  beforeAll(async () => {
    const adm = await criarPessoa("AdmConc", sufixo, { administrador: true });
    A = await entrar(adm, cfg.url, cfg.anon);
    B = await entrar(adm, cfg.url, cfg.anon); // a mesma pessoa em dois aparelhos
  });

  async function fotoPendente(cliente: SupabaseClient): Promise<string> {
    const { data, error } = await cliente.rpc("guardar_imagem_pendente_estudo", {
      p_papel: "foto",
      p_largura: 8,
      p_altura: 8,
      p_leitura: HEX_JPEG,
      p_miniatura: null as never,
    });
    if (error) throw error;
    return data as string;
  }

  const blocoTexto = (id: string, texto: string) => ({ id, tipo: "texto", texto });
  const blocoFotos = (id: string, imagem: string, descricao: string) => ({
    id,
    tipo: "fotos",
    fotos: [{ imagem_id: imagem, descricao, legenda: null }],
  });

  const salvar = (cliente: SupabaseClient, id: string | null, titulo: string, blocos: unknown[]) =>
    cliente.rpc("salvar_estudo", { p_id: id as never, p_ministerio: null as never, p_titulo: titulo, p_resumo: "Resumo fictício.", p_capa: null as never, p_blocos: blocos as never });

  async function criarBase(rotulo: string): Promise<string> {
    const { data, error } = await salvar(A, null, `Base ${rotulo} ${sufixo}`, [blocoTexto(randomUUID(), "Texto inicial.")]);
    if (error) throw error;
    return data as string;
  }

  async function estadoDoBanco(id: string) {
    const [{ data: blocos }, { data: imagens }, { data: estudo }] = await Promise.all([
      admin.from("blocos_estudo").select("id, tipo, texto, posicao").eq("estudo_id", id).order("posicao"),
      admin.from("imagens_estudo").select("id, bloco_id, descricao, papel").eq("estudo_id", id),
      admin.from("estudos").select("titulo, situacao, publicado_em").eq("id", id).single(),
    ]);
    return { blocos: blocos ?? [], imagens: imagens ?? [], estudo: estudo! };
  }

  it(`${RODADAS} rodadas: duas gravações simultâneas deixam o conteúdo inteiro de UMA delas (blocos e fotos juntos)`, async () => {
    for (let n = 1; n <= RODADAS; n++) {
      const id = await criarBase(`E20 r${n}`);
      const [a1, a2, b1] = await Promise.all([fotoPendente(A), fotoPendente(A), fotoPendente(B)]);
      const idsA = [randomUUID(), randomUUID(), randomUUID()];
      const idsB = [randomUUID(), randomUUID()];
      const blocosA = [blocoTexto(idsA[0], `Texto A${n}`), blocoFotos(idsA[1], a1, "Foto A1"), blocoFotos(idsA[2], a2, "Foto A2")];
      const blocosB = [blocoFotos(idsB[0], b1, "Foto B1"), blocoTexto(idsB[1], `Texto B${n}`)];

      const [ra, rb] = await Promise.all([salvar(A, id, `Título A${n}`, blocosA), salvar(B, id, `Título B${n}`, blocosB)]);
      expect(ra.error, `rodada ${n}: A sem erro de trava`).toBeNull();
      expect(rb.error, `rodada ${n}: B sem erro de trava`).toBeNull();

      const { blocos, imagens, estudo } = await estadoDoBanco(id);
      const idsDosBlocos = blocos.map((b) => b.id);
      const ehA = estudo.titulo === `Título A${n}`;
      expect(idsDosBlocos, `rodada ${n}: blocos de uma só gravação`).toEqual(ehA ? idsA : idsB);
      const fotos = imagens.filter((i) => i.papel === "foto").map((i) => i.descricao).sort();
      expect(fotos, `rodada ${n}: as fotos são as da MESMA gravação`).toEqual(ehA ? ["Foto A1", "Foto A2"] : ["Foto B1"]);
      expect(imagens.every((i) => i.bloco_id !== null && idsDosBlocos.includes(i.bloco_id as string))).toBe(true);
    }
  });

  it("duas gravações do MESMO bloco: fica o texto de uma delas, sem duplicar o bloco", async () => {
    const id = await criarBase("mesmo bloco");
    const bloco = randomUUID();
    const [r1, r2] = await Promise.all([
      salvar(A, id, "Mesmo bloco 1", [blocoTexto(bloco, "Versão 1")]),
      salvar(B, id, "Mesmo bloco 2", [blocoTexto(bloco, "Versão 2")]),
    ]);
    expect(r1.error).toBeNull();
    expect(r2.error).toBeNull();
    const { blocos, estudo } = await estadoDoBanco(id);
    expect(blocos).toHaveLength(1);
    expect(blocos[0].texto).toBe(estudo.titulo.endsWith("1") ? "Versão 1" : "Versão 2");
  });

  it(`${RODADAS} rodadas: salvar e publicar ao mesmo tempo deixam o estudo publicado, com a data e os blocos de quem salvou`, async () => {
    for (let n = 1; n <= RODADAS; n++) {
      const id = await criarBase(`pub r${n}`);
      const ids = [randomUUID(), randomUUID()];
      const [rs, rp] = await Promise.all([
        salvar(A, id, `Salvo e publicado ${n}`, [blocoTexto(ids[0], "Um."), blocoTexto(ids[1], "Dois.")]),
        B.rpc("publicar_estudo", { p_id: id }),
      ]);
      expect(rs.error, `rodada ${n}: salvar`).toBeNull();
      expect(rp.error, `rodada ${n}: publicar`).toBeNull();
      const { blocos, estudo } = await estadoDoBanco(id);
      expect(estudo.situacao).toBe("publicado");
      expect(estudo.publicado_em).not.toBeNull();
      expect(blocos.map((b) => b.id)).toEqual(ids);
      expect(estudo.titulo).toBe(`Salvo e publicado ${n}`);
    }
  });

  it(`${RODADAS} rodadas: duas publicações simultâneas, uma vence e a outra recebe transicao_invalida`, async () => {
    for (let n = 1; n <= RODADAS; n++) {
      const id = await criarBase(`dupla r${n}`);
      const [r1, r2] = await Promise.all([A.rpc("publicar_estudo", { p_id: id }), B.rpc("publicar_estudo", { p_id: id })]);
      const erros = [r1.error?.message, r2.error?.message];
      expect(erros.filter((e) => e === undefined), `rodada ${n}: só uma vence`).toHaveLength(1);
      expect(erros.filter((e) => e === "transicao_invalida"), `rodada ${n}: a outra recebe transicao_invalida`).toHaveLength(1);
      const { estudo } = await estadoDoBanco(id);
      expect(estudo.situacao).toBe("publicado");
      expect(estudo.publicado_em).not.toBeNull();
    }
  });
});

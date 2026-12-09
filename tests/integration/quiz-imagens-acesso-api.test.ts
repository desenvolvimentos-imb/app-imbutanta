// Feature 016: o acesso às imagens do quiz pela API pública, com sessões reais. Quem vê o quiz vê a imagem; quem não vê recebe
// o MESMO que uma imagem que não existe; o rascunho só é visto por quem gerencia; os metadados não trazem a chave do gabarito.
import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { SENHA } from "../e2e/ajuda/informativos";
import type { SiglaDoAtorEstudo } from "../e2e/ajuda/estudos";
import { montarMatrizQuiz, QUEM_VE_QUIZ, type MatrizQuiz } from "../e2e/ajuda/quiz";
import { criarImagemDireta } from "../e2e/ajuda/imagens-quiz";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

const ATORES: SiglaDoAtorEstudo[] = ["ADM", "LX", "LY", "PX", "REB", "ENT", "NM", "PEN"];

describe("quiz com imagens: acesso pela API pública", () => {
  const cfg = configLocal();
  let m: MatrizQuiz;
  const clientes = {} as Record<SiglaDoAtorEstudo, SupabaseClient>;
  const visitante = createClient(cfg.url, cfg.anon, opcoes);
  const imagens = {} as Record<"QX2" | "QG1" | "QG2", string>;

  beforeAll(async () => {
    m = await montarMatrizQuiz();
    for (const sigla of ATORES) {
      const c = createClient(cfg.url, cfg.anon, opcoes);
      const { error } = await c.auth.signInWithPassword({ email: m.atores[sigla].email, password: SENHA });
      if (error) throw error;
      clientes[sigla] = c;
    }
    imagens.QX2 = await criarImagemDireta({ quiz: m.quizzes.QX2, alternativaIndice: 1, cor: "#aa3333" });
    imagens.QG1 = await criarImagemDireta({ quiz: m.quizzes.QG1, cor: "#33aa33" });
    imagens.QG2 = await criarImagemDireta({ quiz: m.quizzes.QG2, cor: "#3333aa" });
  }, 120_000);

  const estudoDe = (c: "QX2" | "QG1" | "QG2") => m.estudos[({ QX2: "X2", QG1: "G1", QG2: "G2" } as const)[c]];

  for (const sigla of ATORES) {
    it(`${sigla}: vê as imagens só dos quizzes que a matriz permite ver`, async () => {
      for (const codigo of ["QX2", "QG1", "QG2"] as const) {
        const { data, error } = await clientes[sigla].from("imagens_quiz").select("id").eq("id", imagens[codigo]);
        expect(error).toBeNull();
        expect((data ?? []).length === 1, `${sigla} ${codigo}`).toBe(QUEM_VE_QUIZ[codigo].includes(sigla));

        const bytes = await clientes[sigla].rpc("ler_imagem_quiz", { p_estudo: estudoDe(codigo), p_imagem: imagens[codigo], p_tamanho: "leitura" });
        expect(bytes.error).toBeNull();
        expect(bytes.data !== null, `${sigla} ${codigo} bytes`).toBe(QUEM_VE_QUIZ[codigo].includes(sigla));
      }
    });
  }

  it("quem não vê recebe o mesmo de uma imagem inexistente", async () => {
    const inexistente = await clientes.PEN.rpc("ler_imagem_quiz", { p_estudo: estudoDe("QG1"), p_imagem: randomUUID(), p_tamanho: "leitura" });
    const negada = await clientes.PEN.rpc("ler_imagem_quiz", { p_estudo: estudoDe("QG1"), p_imagem: imagens.QG1, p_tamanho: "leitura" });
    expect(negada.error).toEqual(inexistente.error);
    expect(negada.data).toEqual(inexistente.data);
  });

  it("o estudo errado na rota não entrega a imagem de outro estudo", async () => {
    const r = await clientes.ADM.rpc("ler_imagem_quiz", { p_estudo: estudoDe("QG2"), p_imagem: imagens.QX2, p_tamanho: "leitura" });
    expect(r.data).toBeNull();
  });

  it("os metadados não trazem a chave do gabarito nem a data de criação", async () => {
    const { data, error } = await clientes.PX.from("imagens_quiz").select("*");
    expect(error?.code).toBe("42501"); // select * pediria criado_em, que não é concedido
    expect(data).toBeNull();
    const ok = await clientes.PX.from("imagens_quiz").select("id, quiz_id, pergunta_id, alternativa_id, descricao, largura, altura").eq("id", imagens.QX2);
    expect(ok.error).toBeNull();
    expect(JSON.stringify(ok.data)).not.toMatch(/correta|gabarito|criado/i);
  });

  it("ninguém escreve nas imagens pela API, e o visitante não lê nada", async () => {
    const r = await clientes.ADM.from("imagens_quiz").delete().eq("id", imagens.QG1);
    expect(r.error?.code).toBe("42501");
    const p = await clientes.ADM.from("imagens_pendentes_quiz").select("id");
    expect(p.error?.code).toBe("42501");
    const v = await visitante.from("imagens_quiz").select("id").limit(1);
    expect(v.error?.code).toBe("42501");
    const rpc = await visitante.rpc("ler_imagem_quiz", { p_estudo: estudoDe("QX2"), p_imagem: imagens.QX2, p_tamanho: "leitura" });
    expect(rpc.error?.code).toBe("42501");
  });
});

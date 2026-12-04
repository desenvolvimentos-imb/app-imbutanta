// T020: envios SIMULTÂNEOS (Q7). Dez chamadas ao mesmo tempo com o MESMO identificador deixam uma linha só; dez com
// identificadores diferentes deixam dez; a pontuação é a mesma em todas as respostas repetidas. Q20: envio × despublicar (e
// envio × despublicar seguido de salvar) simultâneos, 20 rodadas: ou a tentativa conta INTEIRA antes da mudança, ou é recusada com
// `quiz_mudou` sem gravar nada; nunca outro erro (nem impasse).
import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { clienteAdmin } from "../e2e/ajuda/admin";
import { criarEstudoDireto, limparEstudos } from "../e2e/ajuda/estudos";
import { criarPessoa, SENHA } from "../e2e/ajuda/informativos";
import { criarQuizDireto, respostasPara, type QuizCriado } from "../e2e/ajuda/quiz";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

describe("quiz: envio simultâneo (idempotência)", () => {
  let quiz: QuizCriado;
  let cliente: SupabaseClient;
  let gestor: SupabaseClient;
  let pessoaId: string;
  let estudoId: string;

  beforeAll(async () => {
    await limparEstudos();
    const sufixo = `${Date.now()}${Math.floor(Math.random() * 100)}`;
    const pessoa = await criarPessoa("Conc", sufixo);
    pessoaId = pessoa.id;
    const adm = await criarPessoa("AdmC", sufixo, { administrador: true });
    const { id } = await criarEstudoDireto({ escopo: null, titulo: `Estudo concorrente ${sufixo}` });
    estudoId = id;
    quiz = await criarQuizDireto({ estudoId: id, rotulo: "QC" });
    const cfg = configLocal();
    cliente = createClient(cfg.url, cfg.anon, opcoes);
    const { error } = await cliente.auth.signInWithPassword({ email: pessoa.email, password: SENHA });
    if (error) throw error;
    gestor = createClient(cfg.url, cfg.anon, opcoes);
    const { error: erroGestor } = await gestor.auth.signInWithPassword({ email: adm.email, password: SENHA });
    if (erroGestor) throw erroGestor;
  }, 120_000);

  const enviar = (tentativa: string) =>
    cliente.rpc("enviar_tentativa_quiz", { p_tentativa: tentativa, p_quiz: quiz.quizId, p_versao: quiz.versao, p_respostas: respostasPara(quiz, [1, 3, 1]) });
  const linhas = async () => {
    const { count } = await clienteAdmin().from("tentativas_quiz").select("id", { count: "exact", head: true }).eq("quiz_id", quiz.quizId).eq("pessoa_id", pessoaId);
    return count ?? 0;
  };

  it("10 envios do MESMO identificador deixam 1 linha e a mesma pontuação em todos", async () => {
    const antes = await linhas();
    const id = randomUUID();
    const rs = await Promise.all(Array.from({ length: 10 }, () => enviar(id)));
    for (const r of rs) {
      expect(r.error).toBeNull();
      expect(`${r.data.acertos}/${r.data.total}`).toBe("2/3");
    }
    expect(rs.filter((r) => r.data.repetida === false)).toHaveLength(1);
    expect((await linhas()) - antes).toBe(1);
  });

  // Um único disparo raramente cai na janela entre "esta tentativa já existe?" e a gravação; 40 rodadas de 10 chamadas quase certamente caem.
  // Sem `on conflict do nothing` na gravação, a perdedora da corrida recebe violação de unicidade em vez de "repetida" (sabotagem 3 da T072).
  it("40 rodadas de 10 envios simultâneos do mesmo identificador: nenhum erro e uma linha por rodada", async () => {
    const antes = await linhas();
    for (let rodada = 0; rodada < 40; rodada++) {
      const id = randomUUID();
      const rs = await Promise.all(Array.from({ length: 10 }, () => enviar(id)));
      for (const r of rs) expect(r.error, `rodada ${rodada}`).toBeNull();
      expect(rs.filter((r) => r.data.repetida === false), `rodada ${rodada}`).toHaveLength(1);
    }
    expect((await linhas()) - antes).toBe(40);
  }, 120_000);

  it("10 envios com identificadores diferentes deixam 10 linhas", async () => {
    const antes = await linhas();
    const rs = await Promise.all(Array.from({ length: 10 }, () => enviar(randomUUID())));
    for (const r of rs) expect(r.error).toBeNull();
    expect((await linhas()) - antes).toBe(10);
  });

  // Q20: o quiz volta a ficar publicado, com versão nova, e as tentativas da pessoa somem, antes de cada rodada.
  const prepararRodada = async () => {
    const admin = clienteAdmin();
    quiz = { ...quiz, versao: randomUUID() };
    await admin.from("tentativas_quiz").delete().eq("quiz_id", quiz.quizId).eq("pessoa_id", pessoaId);
    const { error } = await admin.from("quizzes").update({ situacao: "publicado", versao: quiz.versao }).eq("id", quiz.quizId);
    if (error) throw error;
  };

  for (const variante of ["despublicar", "despublicar e salvar"] as const) {
    it(`Q20: envio × ${variante} simultâneos, 20 rodadas: conta inteiro antes ou é recusado sem gravar`, async () => {
      let contadas = 0;
      let recusadas = 0;
      for (let i = 0; i < 20; i++) {
        await prepararRodada();
        const tentativa = randomUUID();
        const mudanca = async () => {
          const r = await gestor.rpc("despublicar_quiz", { p_estudo: estudoId });
          if (variante === "despublicar e salvar") {
            // Regrava as MESMAS perguntas (mesmos ids): a versão muda e o quiz continua com o que o leitor respondia.
            const perguntas = quiz.perguntas.map((p) => ({
              id: p.id,
              enunciado: p.enunciado,
              explicacao: p.explicacao,
              alternativas: p.alternativas.map((a) => ({ id: a.id, texto: a.texto })),
              correta_id: p.corretaId,
            }));
            const s = await gestor.rpc("salvar_quiz", { p_estudo: estudoId, p_perguntas: perguntas });
            return { r, s };
          }
          return { r };
        };
        const [envio, mud] = await Promise.all([enviar(tentativa), mudanca()]);
        expect(mud.r.error, `rodada ${i}: despublicar`).toBeNull();
        const { count } = await clienteAdmin().from("tentativas_quiz").select("id", { count: "exact", head: true }).eq("id", tentativa);
        if (envio.error) {
          expect(envio.error.message, `rodada ${i}: só quiz_mudou é aceitável`).toBe("quiz_mudou");
          expect(count, `rodada ${i}: recusada não grava nada`).toBe(0);
          recusadas++;
        } else {
          expect(`${envio.data.acertos}/${envio.data.total}`, `rodada ${i}: pontuação inteira`).toBe("2/3");
          expect(count, `rodada ${i}: contada inteira`).toBe(1);
          contadas++;
        }
      }
      expect(contadas + recusadas).toBe(20);
    }, 120_000);
  }
});

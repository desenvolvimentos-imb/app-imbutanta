// T030 (feature 017): conclusão dos estudos pela API pública, com sessões reais. Só a dona lê as conclusões (nem administrador, nem líder); não há escrita direta;
// marcar um estudo que não pode ler dá o MESMO erro de um que não existe; os totais só vão a quem gerencia. Todo "negado" tem controle positivo.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { SENHA } from "../e2e/ajuda/informativos";
import { montarMatrizEstudos, type MatrizEstudos, type SiglaDoAtorEstudo } from "../e2e/ajuda/estudos";
import { LIMIAR_TOTAIS } from "@/lib/progresso/limites";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

const ATORES: SiglaDoAtorEstudo[] = ["ADM", "LX", "PX", "NM", "EXP", "PEN"];

describe("conclusão dos estudos: acesso pela API pública", () => {
  const cfg = configLocal();
  let m: MatrizEstudos;
  const c = {} as Record<SiglaDoAtorEstudo, SupabaseClient>;
  const visitante = createClient(cfg.url, cfg.anon, opcoes);

  beforeAll(async () => {
    m = await montarMatrizEstudos();
    for (const sigla of ATORES) {
      const cli = createClient(cfg.url, cfg.anon, opcoes);
      const { error } = await cli.auth.signInWithPassword({ email: m.atores[sigla].email, password: SENHA });
      if (error) throw error;
      c[sigla] = cli;
    }
  }, 120_000);

  const marcar = (sigla: SiglaDoAtorEstudo, estudo: string) => c[sigla].rpc("marcar_conclusao_estudo", { p_estudo: estudo });

  it("controle positivo: PX (participante de X) marca X2 e recebe a data", async () => {
    const r = await marcar("PX", m.estudos.X2);
    expect(r.error).toBeNull();
    expect(typeof r.data).toBe("string");
  });

  it("cada pessoa lê SÓ as próprias conclusões: nem o administrador nem a líder veem a de PX", async () => {
    expect((await marcar("LX", m.estudos.X2)).error).toBeNull();
    expect((await marcar("ADM", m.estudos.G2)).error).toBeNull();
    for (const sigla of ["PX", "LX", "ADM"] as const) {
      const r = await c[sigla].from("conclusoes_estudo").select("*");
      expect(r.error).toBeNull();
      expect((r.data ?? []).length).toBeGreaterThan(0); // controle: a própria existe
      for (const linha of r.data ?? []) expect(linha.pessoa_id).toBe(m.atores[sigla].id);
    }
    const alheia = await c.ADM.from("conclusoes_estudo").select("*").eq("pessoa_id", m.atores.PX.id);
    expect(alheia.error).toBeNull();
    expect(alheia.data).toEqual([]);
    const lx = await c.LX.from("conclusoes_estudo").select("*").eq("pessoa_id", m.atores.PX.id);
    expect(lx.data).toEqual([]);
  });

  it("não há escrita direta na tabela, nem para a dona nem para o administrador", async () => {
    const ins = await c.PX.from("conclusoes_estudo").insert({ estudo_id: m.estudos.G2, pessoa_id: m.atores.PX.id });
    expect(ins.error?.code).toBe("42501");
    const upd = await c.PX.from("conclusoes_estudo").update({ concluido_em: new Date().toISOString() }).eq("pessoa_id", m.atores.PX.id);
    expect(upd.error?.code).toBe("42501");
    const del = await c.ADM.from("conclusoes_estudo").delete().eq("pessoa_id", m.atores.PX.id);
    expect(del.error?.code).toBe("42501");
  });

  it("marcar estudo que não pode ler dá o MESMO erro de um que não existe (rascunho, arquivado, outro ministério, inexistente, pendente)", async () => {
    const inexistente = "00000000-0000-0000-0000-00000000dead";
    const erros = await Promise.all([
      marcar("NM", m.estudos.X2), // outro ministério
      marcar("NM", inexistente),
      marcar("LX", m.estudos.X1), // rascunho (nem a líder)
      marcar("NM", m.estudos.G3), // arquivado
      marcar("PEN", m.estudos.G2), // conta pendente
      marcar("EXP", m.estudos.X2), // saiu do ministério
    ]);
    for (const r of erros) expect(r.error?.message).toBe("estudo_indisponivel");
  });

  it("visitante sem login: permissão negada na tabela e nas funções", async () => {
    expect((await visitante.from("conclusoes_estudo").select("estudo_id")).error?.code).toBe("42501");
    expect((await visitante.rpc("marcar_conclusao_estudo", { p_estudo: m.estudos.G2 })).error?.code).toBe("42501");
    expect((await visitante.rpc("resumo_progresso")).error?.code).toBe("42501");
  });

  it("a lista com progresso mostra a SUA data e nunca o título de estudo que a pessoa não pode ler", async () => {
    const nm = await c.NM.from("estudos_com_progresso").select("titulo, concluido_em").eq("situacao", "publicado");
    expect(nm.error).toBeNull();
    const titulos = (nm.data ?? []).map((l) => l.titulo);
    expect(titulos).toContain(m.titulos.G2); // controle: o que ele pode ler aparece
    expect(titulos).not.toContain(m.titulos.X2);
    expect(titulos).not.toContain(m.titulos.Y2);
    const px = await c.PX.from("estudos_com_progresso").select("titulo, concluido_em").eq("id", m.estudos.X2);
    expect(px.data?.[0]?.concluido_em).toBeTruthy();
    const lxy = await c.ADM.from("estudos_com_progresso").select("concluido_em").eq("id", m.estudos.X2);
    expect(lxy.data?.[0]?.concluido_em).toBeNull(); // ADM não concluiu X2: a de PX não aparece para ele
  });

  it("totais: só quem gerencia; participante e fora do ministério recebem sem_permissao; a resposta não traz nomes", async () => {
    for (const sigla of ["PX", "NM"] as const) {
      expect((await c[sigla].rpc("totais_conclusao_estudo", { p_estudo: m.estudos.X2 })).error?.message).toBe("sem_permissao");
    }
    for (const sigla of ["ADM", "LX"] as const) {
      const r = await c[sigla].rpc("totais_conclusao_estudo", { p_estudo: m.estudos.X2 });
      expect(r.error).toBeNull();
      const chaves = Object.keys(r.data as object).sort();
      expect(chaves).toSatisfy((k: string[]) => k.join() === "suficiente" || k.join() === "com_acesso,concluiram,suficiente");
      if ((r.data as { suficiente: boolean }).suficiente) {
        const t = r.data as { concluiram: number; com_acesso: number };
        expect(t.com_acesso).toBeGreaterThanOrEqual(LIMIAR_TOTAIS);
        expect(t.concluiram).toBeLessThanOrEqual(t.com_acesso);
      }
    }
    expect((await visitante.rpc("totais_conclusao_estudo", { p_estudo: m.estudos.X2 })).error?.code).toBe("42501");
  });

  it("o limiar do banco é o mesmo da tela", async () => {
    const r = await c.ADM.rpc("limiar_totais_conclusao");
    expect(r.error).toBeNull();
    expect(r.data).toBe(LIMIAR_TOTAIS);
  });

  it("desmarcar e limpar só mexem nas próprias", async () => {
    expect((await c.LX.rpc("desmarcar_conclusao_estudo", { p_estudo: m.estudos.X2 })).error).toBeNull();
    const px = await c.PX.from("conclusoes_estudo").select("estudo_id").eq("estudo_id", m.estudos.X2);
    expect(px.data).toHaveLength(1); // a de PX ficou
    const limpo = await c.ADM.rpc("limpar_meu_progresso");
    expect(limpo.error).toBeNull();
    expect(limpo.data).toBeGreaterThan(0);
    const aindaPx = await c.PX.from("conclusoes_estudo").select("estudo_id");
    expect((aindaPx.data ?? []).length).toBeGreaterThan(0);
  });
});

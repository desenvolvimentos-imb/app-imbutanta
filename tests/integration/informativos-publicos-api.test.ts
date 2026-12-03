// T027 (feature 008): as funções PÚBLICAS de informativos chamadas pela API REAL do Supabase (PostgREST), com a
// chave pública e sem JWT (visitante) e com login de verdade (membro, administrador, conta pendente). Prova que
// o resultado é IDÊNTICO para os 4 e que o visitante não alcança nada além das 3 funções: nem tabela, nem coluna,
// nem escrita, nem as funções de gestão. Fonte: specs/008-pagina-publica-informativos/contracts/matriz-acesso-publico.md.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { clienteAdmin } from "../e2e/ajuda/admin";
import { criarInformativoDireto, criarMinisterio, criarPessoa, diaEm, haDias, SENHA, type Pessoa } from "../e2e/ajuda/informativos";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

const PUBLICOS = ["P1", "P2", "P3", "P4"];
const COM_IMAGEM = ["P1", "P3", "P4"];
const NAO_PUBLICOS = ["R1", "R2", "G1", "A1", "V1", "X1", "X2", "XA", "D1", "N1"];
const ATORES = ["ANO", "NM", "ADM", "PEN"] as const;
const UUID_INEXISTENTE = "00000000-0000-0000-0000-00000000f0f0";

describe("informativos públicos: as 3 funções pela API real (matriz §3)", () => {
  const cfg = configLocal();
  const ids: Record<string, string> = {};
  const clientes = {} as Record<(typeof ATORES)[number], SupabaseClient>;
  const sufixo = `${Date.now()}`.slice(-8);

  beforeAll(async () => {
    const admin = clienteAdmin();
    const ministerio = await criarMinisterio(`Min pública ${sufixo}`);
    const t = (c: string) => `Pub ${c} ${sufixo}`;
    const mk = async (c: string, d: Omit<Parameters<typeof criarInformativoDireto>[0], "titulo">) => (ids[c] = await criarInformativoDireto({ ...d, titulo: t(c) }));
    await mk("P1", { ministerioId: null, publico: true, publicadoEm: haDias(5), comImagem: true });
    await mk("P2", { ministerioId: null, publico: true, fixado: true, publicadoEm: haDias(40) });
    await mk("P3", { ministerioId: null, publico: true, validade: diaEm(1), publicadoEm: haDias(7), comImagem: true });
    await mk("P4", { ministerioId: null, publico: true, publicadoEm: haDias(30), comImagem: true });
    await mk("R1", { ministerioId: null, publico: true, situacao: "rascunho", comImagem: true });
    await mk("R2", { ministerioId: null, publico: false, situacao: "rascunho" });
    await mk("G1", { ministerioId: null, publico: false, comImagem: true });
    await mk("A1", { ministerioId: null, publico: true, situacao: "arquivado", comImagem: true, publicadoEm: haDias(25) });
    await mk("V1", { ministerioId: null, publico: true, validade: diaEm(-1), comImagem: true, publicadoEm: haDias(28) });
    await mk("X1", { ministerioId: ministerio.id, publico: false, comImagem: true });
    await mk("X2", { ministerioId: ministerio.id, publico: false, situacao: "rascunho" });
    await mk("XA", { ministerioId: ministerio.id, publico: false, situacao: "arquivado", comImagem: true, publicadoEm: haDias(15) });
    // D1: existiu e foi excluído (a imagem vai junto).
    await mk("D1", { ministerioId: null, publico: true, comImagem: true });
    await admin.from("informativos").delete().eq("id", ids.D1);
    ids.N1 = UUID_INEXISTENTE;

    const pessoas: Record<string, Pessoa> = {
      NM: await criarPessoa("Nm", sufixo),
      ADM: await criarPessoa("Adm", sufixo, { administrador: true }),
      PEN: await criarPessoa("Pen", sufixo, { situacao: "pendente" }),
    };
    clientes.ANO = createClient(cfg.url, cfg.anon, opcoes);
    for (const a of ["NM", "ADM", "PEN"] as const) {
      const c = createClient(cfg.url, cfg.anon, opcoes);
      const { error } = await c.auth.signInWithPassword({ email: pessoas[a].email, password: SENHA });
      if (error) throw error;
      clientes[a] = c;
    }
  });

  const codigoDe = (id: string) => Object.keys(ids).find((c) => ids[c] === id);

  for (const ator of ATORES) {
    it(`${ator}: a lista traz exatamente os 4 públicos, fixado primeiro`, async () => {
      const { data, error } = await clientes[ator].rpc("listar_informativos_publicos", { p_limite: 101 });
      expect(error).toBeNull();
      const meus = (data as { id: string }[]).map((l) => codigoDe(l.id)).filter(Boolean);
      expect(meus).toEqual(["P2", "P1", "P3", "P4"]);
    });

    it(`${ator}: a leitura devolve só os públicos (zero linhas para os outros dez)`, async () => {
      for (const c of [...PUBLICOS, ...NAO_PUBLICOS]) {
        const { data, error } = await clientes[ator].rpc("ler_informativo_publico", { p_id: ids[c] });
        expect(error, `${ator} lê ${c}`).toBeNull();
        expect((data as unknown[]).length, `${ator} lê ${c}`).toBe(PUBLICOS.includes(c) ? 1 : 0);
      }
    });

    it(`${ator}: a imagem sai só de P1, P3 e P4, como binário JPEG`, async () => {
      for (const c of [...PUBLICOS, ...NAO_PUBLICOS]) {
        for (const tamanho of ["leitura", "miniatura"]) {
          const chave = (await clientes[ator].auth.getSession()).data.session?.access_token ?? cfg.anon;
          const r = await fetch(`${cfg.url}/rest/v1/rpc/ler_imagem_informativo_publica`, {
            method: "POST",
            headers: { apikey: cfg.anon, Authorization: `Bearer ${chave}`, "Content-Type": "application/json", Accept: "application/octet-stream" },
            body: JSON.stringify({ p_id: ids[c], p_tamanho: tamanho }),
          });
          expect(r.ok, `${ator} ${c} ${tamanho}`).toBe(true);
          const corpo = Buffer.from(await r.arrayBuffer());
          if (COM_IMAGEM.includes(c)) {
            expect(corpo.subarray(0, 2).toString("hex"), `${ator} ${c} ${tamanho}`).toBe("ffd8");
          } else {
            expect(corpo.length === 0 || corpo.toString() === "null", `${ator} ${c} ${tamanho} sem bytes`).toBe(true);
          }
        }
      }
    });
  }

  describe("o visitante não alcança nada além das 3 funções (A1 a A13)", () => {
    const visitante = () => clientes.ANO;

    for (const tabela of ["informativos", "informativos_leitura", "imagens_informativo", "perfis", "ministerios_privado"]) {
      it(`A1-A5: select em ${tabela} é recusado ou devolve vazio`, async () => {
        const { data, error } = await visitante().from(tabela).select("*").limit(5);
        expect(error !== null || (data ?? []).length === 0, tabela).toBe(true);
      });
    }

    it("A4: as colunas publico e criado_por não são legíveis", async () => {
      for (const coluna of ["publico", "criado_por"]) {
        const { error } = await visitante().from("informativos").select(coluna).limit(1);
        expect(error, coluna).not.toBeNull();
      }
    });

    it("A6: insert, update e delete em informativos são recusados", async () => {
      expect((await visitante().from("informativos").insert({ titulo: "x", texto: "y" })).error).not.toBeNull();
      const up = await visitante().from("informativos").update({ titulo: "hack" }).eq("id", ids.P1).select();
      expect(up.error !== null || (up.data ?? []).length === 0).toBe(true);
      const del = await visitante().from("informativos").delete().eq("id", ids.P1).select();
      expect(del.error !== null || (del.data ?? []).length === 0).toBe(true);
      const { data } = await clienteAdmin().from("informativos").select("titulo").eq("id", ids.P1).single();
      expect(data?.titulo).toBe(`Pub P1 ${sufixo}`);
    });

    it("A7 e A8: as funções de gestão e de escrita da 007 são recusadas", async () => {
      const chamadas: [string, Record<string, unknown>][] = [
        ["listar_informativos_gestao", {}],
        ["ler_informativo_gestao", { p_id: ids.P1 }],
        ["ministerios_para_informativo", {}],
        ["publicar_informativo", { p_id: ids.P1 }],
        ["arquivar_informativo", { p_id: ids.P1 }],
        ["excluir_informativo", { p_id: ids.P1 }],
      ];
      for (const [nome, args] of chamadas) {
        const { error } = await visitante().rpc(nome, args);
        expect(error, nome).not.toBeNull();
      }
    });

    it("A9: a função interna da regra é recusada", async () => {
      const { error } = await visitante().rpc("informativo_esta_publico", {
        p_ministerio: null,
        p_publico: true,
        p_situacao: "publicado",
        p_validade: null,
      });
      expect(error).not.toBeNull();
    });

    it("A11: p_limite enorme devolve no máximo 101 itens", async () => {
      const { data, error } = await visitante().rpc("listar_informativos_publicos", { p_limite: 10000 });
      expect(error).toBeNull();
      expect((data as unknown[]).length).toBeLessThanOrEqual(101);
    });

    it("A12: tamanho inválido de imagem devolve nulo", async () => {
      const { data, error } = await visitante().rpc("ler_imagem_informativo_publica", { p_id: ids.P1, p_tamanho: "original" });
      expect(error).toBeNull();
      expect(data).toBeNull();
    });

    it("A13: as 4 colunas de ministerios seguem legíveis, como na 002", async () => {
      const { error } = await visitante().from("ministerios").select("id, nome, descricao, ativo").limit(1);
      expect(error).toBeNull();
    });

    it("id que não é UUID é recusado pela API (e a aplicação valida antes de perguntar)", async () => {
      const { error } = await visitante().rpc("ler_informativo_publico", { p_id: "abc" });
      expect(error).not.toBeNull();
    });
  });
});

// T051: a MATRIZ DE ESCRITA pela API pública (`supabase.rpc`), com sessões REAIS: os mesmos atores logados
// chamam criar, editar, publicar, arquivar e excluir em cada escopo (geral, X, Y) e o resultado tem de bater
// com a matriz §4 (administrador: todos os escopos; líder: o ministério que lidera; os demais: nunca).
// Cada chamada usa um informativo NOVO, na situação certa, montado pelo cliente de serviço; o estado depois
// da chamada também é conferido (quem não pode, não altera nada). Fonte:
// specs/007-informativos-igreja-ministerios/contracts/matriz-permissoes.md.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { clienteAdmin } from "../e2e/ajuda/admin";
import { criarInformativoDireto, montarMatriz, SENHA, type Matriz, type SiglaDoAtor } from "../e2e/ajuda/informativos";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

const ATORES: SiglaDoAtor[] = ["ADM", "LX", "LY", "PX", "EXP", "NM", "PEN"];
type Escopo = "G" | "X" | "Y";
const ESCOPOS: Escopo[] = ["G", "X", "Y"];
const PODEM: Record<Escopo, SiglaDoAtor[]> = { G: ["ADM"], X: ["ADM", "LX"], Y: ["ADM", "LY"] };

describe("informativos: escrita pela API pública, por pessoa (matriz §4)", () => {
  const cfg = configLocal();
  const admin = clienteAdmin();
  let matriz: Matriz;
  const clientes = {} as Record<SiglaDoAtor, SupabaseClient>;
  const visitante = createClient(cfg.url, cfg.anon, opcoes);

  beforeAll(async () => {
    matriz = await montarMatriz();
    for (const sigla of ATORES) {
      const cliente = createClient(cfg.url, cfg.anon, opcoes);
      const { error } = await cliente.auth.signInWithPassword({ email: matriz.atores[sigla].email, password: SENHA });
      if (error) throw error;
      clientes[sigla] = cliente;
    }
  });

  const ministerioDe = (e: Escopo) => (e === "G" ? null : matriz.ministerios[e].id);
  const novo = (e: Escopo, situacao: "rascunho" | "publicado" | "arquivado", rotulo: string) =>
    criarInformativoDireto({ ministerioId: ministerioDe(e), situacao, titulo: `Escrita ${rotulo} ${e} ${matriz.sufixo}`, criadoPor: matriz.atores.ADM.id });
  const situacaoNoBanco = async (id: string) => {
    const { data } = await admin.from("informativos").select("situacao, titulo").eq("id", id).maybeSingle();
    return data as { situacao: string; titulo: string } | null;
  };

  for (const escopo of ESCOPOS) {
    for (const sigla of ATORES) {
      const pode = PODEM[escopo].includes(sigla);

      it(`${sigla} ${pode ? "PODE" : "não pode"} criar no escopo ${escopo}`, async () => {
        const titulo = `Criado por ${sigla} em ${escopo} ${matriz.sufixo}`;
        const { data, error } = await clientes[sigla].rpc("criar_informativo", {
          p_ministerio: ministerioDe(escopo),
          p_titulo: titulo,
          p_texto: "Texto fictício.",
          p_fixado: false,
          p_publico: false,
          p_validade: null,
        });
        if (pode) {
          expect(error).toBeNull();
          const criado = (Array.isArray(data) ? data[0] : data) as { id: string; situacao: string };
          expect(criado.situacao).toBe("rascunho");
        } else {
          expect(error?.message).toBe("sem_permissao");
          const { data: vazio } = await admin.from("informativos").select("id").eq("titulo", titulo);
          expect(vazio).toEqual([]);
        }
      });

      it(`${sigla} ${pode ? "PODE" : "não pode"} editar no escopo ${escopo}`, async () => {
        const id = await novo(escopo, "publicado", "editar");
        const { error } = await clientes[sigla].rpc("editar_informativo", {
          p_id: id,
          p_titulo: `Editado por ${sigla}`,
          p_texto: "Texto fictício editado.",
          p_fixado: false,
          p_publico: false,
          p_validade: null,
        });
        const depois = await situacaoNoBanco(id);
        if (pode) {
          expect(error).toBeNull();
          expect(depois?.titulo).toBe(`Editado por ${sigla}`);
        } else {
          expect(error?.message).toBe("sem_permissao");
          expect(depois?.titulo).toBe(`Escrita editar ${escopo} ${matriz.sufixo}`);
        }
      });

      it(`${sigla} ${pode ? "PODE" : "não pode"} publicar no escopo ${escopo}`, async () => {
        const id = await novo(escopo, "rascunho", "publicar");
        const { error } = await clientes[sigla].rpc("publicar_informativo", { p_id: id });
        const depois = await situacaoNoBanco(id);
        if (pode) {
          expect(error).toBeNull();
          expect(depois?.situacao).toBe("publicado");
        } else {
          expect(error?.message).toBe("sem_permissao");
          expect(depois?.situacao).toBe("rascunho");
        }
      });

      it(`${sigla} ${pode ? "PODE" : "não pode"} arquivar no escopo ${escopo}`, async () => {
        const id = await novo(escopo, "publicado", "arquivar");
        const { error } = await clientes[sigla].rpc("arquivar_informativo", { p_id: id });
        const depois = await situacaoNoBanco(id);
        if (pode) {
          expect(error).toBeNull();
          expect(depois?.situacao).toBe("arquivado");
        } else {
          expect(error?.message).toBe("sem_permissao");
          expect(depois?.situacao).toBe("publicado");
        }
      });

      it(`${sigla} ${pode ? "PODE" : "não pode"} excluir no escopo ${escopo}`, async () => {
        const id = await novo(escopo, "rascunho", "excluir");
        const { error } = await clientes[sigla].rpc("excluir_informativo", { p_id: id });
        const depois = await situacaoNoBanco(id);
        if (pode) {
          expect(error).toBeNull();
          expect(depois).toBeNull();
        } else {
          expect(error?.message).toBe("sem_permissao");
          expect(depois).not.toBeNull();
        }
      });
    }
  }

  it("PEN (conta pendente, com login válido) recebe sem_permissao até no geral", async () => {
    const { error } = await clientes.PEN.rpc("criar_informativo", {
      p_ministerio: matriz.ministerios.X.id,
      p_titulo: "T",
      p_texto: "T",
      p_fixado: false,
      p_publico: false,
      p_validade: null,
    });
    expect(error?.message).toBe("sem_permissao");
    const { data } = await clientes.PEN.rpc("listar_informativos_gestao");
    expect(data ?? []).toEqual([]);
  });

  it("id inexistente: o administrador é avisado (nao_encontrado); os demais recebem sem_permissao", async () => {
    const inexistente = "00000000-0000-4000-8000-0000000000ff";
    for (const sigla of ATORES) {
      const { error } = await clientes[sigla].rpc("arquivar_informativo", { p_id: inexistente });
      expect(error?.message, sigla).toBe(sigla === "ADM" ? "nao_encontrado" : "sem_permissao");
    }
  });

  it("o visitante (sem login) é barrado por permission denied em todas as funções de escrita e de gestão", async () => {
    const id = "00000000-0000-4000-8000-0000000000ff";
    const chamadas: [string, Record<string, unknown>][] = [
      ["criar_informativo", { p_ministerio: null, p_titulo: "T", p_texto: "T", p_fixado: false, p_publico: false, p_validade: null }],
      ["editar_informativo", { p_id: id, p_titulo: "T", p_texto: "T", p_fixado: false, p_publico: false, p_validade: null }],
      ["publicar_informativo", { p_id: id }],
      ["arquivar_informativo", { p_id: id }],
      ["excluir_informativo", { p_id: id }],
      ["salvar_imagem_informativo", { p_id: id, p_descricao: "D", p_leitura: "\\xffd8ff", p_miniatura: "\\xffd8ff" }],
      ["remover_imagem_informativo", { p_id: id }],
      ["ler_informativo_gestao", { p_id: id }],
      ["listar_informativos_gestao", {}],
      ["ministerios_para_informativo", {}],
    ];
    for (const [nome, argumentos] of chamadas) {
      const { error } = await visitante.rpc(nome, argumentos);
      expect(error?.code, nome).toBe("42501");
    }
  });

  it("as funções internas não são chamáveis por ninguém de fora", async () => {
    const id = "00000000-0000-4000-8000-0000000000ff";
    for (const [nome, argumentos] of [
      ["exigir_gestor_informativo", { p_id: id }],
      ["exigir_fixados_livres", { p_ministerio: null }],
      ["exigir_ministerio_ativo_para_publicar", { p_ministerio: null }],
      ["eh_administrador_aprovado", {}],
    ] as [string, Record<string, unknown>][]) {
      const { error } = await clientes.ADM.rpc(nome, argumentos);
      expect(error?.code, nome).toBe("42501");
    }
  });
});

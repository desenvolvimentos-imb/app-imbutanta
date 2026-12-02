// T016: a MATRIZ DE LEITURA pela API pública (PostgREST), com sessões REAIS (login de verdade e JWT de
// verdade), contra o Supabase local. O teste do banco (077) prova a regra numa conexão só; este prova que
// ela também vale por onde o navegador e qualquer pessoa com a chave pública chegam: tabela, visão e
// imagem. Os atores são os que a exigência pede (ADM, líder de outro ministério, participante,
// ex-participante, membro de fora e conta PENDENTE com login válido) mais o líder do ministério e o
// visitante sem login. Fonte: specs/007-informativos-igreja-ministerios/contracts/matriz-permissoes.md.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import {
  CODIGOS_DE_INFORMATIVO,
  COM_IMAGEM,
  montarMatriz,
  QUEM_LE,
  SENHA,
  type CodigoDeInformativo,
  type Matriz,
  type SiglaDoAtor,
} from "../e2e/ajuda/informativos";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

const ATORES_COM_LOGIN: SiglaDoAtor[] = ["ADM", "LX", "LY", "PX", "EXP", "NM", "PEN"];

describe("informativos: leitura pela API pública, por pessoa (matriz §3)", () => {
  const cfg = configLocal();
  let matriz: Matriz;
  const clientes = {} as Record<SiglaDoAtor, SupabaseClient>;
  const visitante = createClient(cfg.url, cfg.anon, opcoes);

  beforeAll(async () => {
    matriz = await montarMatriz();
    for (const sigla of ATORES_COM_LOGIN) {
      const cliente = createClient(cfg.url, cfg.anon, opcoes);
      const { error } = await cliente.auth.signInWithPassword({ email: matriz.atores[sigla].email, password: SENHA });
      if (error) throw error;
      clientes[sigla] = cliente;
    }
  });

  const idsDaMatriz = () => Object.values(matriz.informativos);
  const codigoDe = (id: string) => CODIGOS_DE_INFORMATIVO.find((c) => matriz.informativos[c] === id) as CodigoDeInformativo;
  const esperadoPara = (sigla: SiglaDoAtor): CodigoDeInformativo[] =>
    CODIGOS_DE_INFORMATIVO.filter((c) => QUEM_LE[c].includes(sigla));

  for (const sigla of ATORES_COM_LOGIN) {
    it(`${sigla}: a visão informativos_leitura mostra exatamente o que a matriz permite`, async () => {
      const { data, error } = await clientes[sigla].from("informativos_leitura").select("id").in("id", idsDaMatriz());
      expect(error).toBeNull();
      const vistos = (data ?? []).map((l) => codigoDe(l.id as string)).sort();
      expect(vistos).toEqual([...esperadoPara(sigla)].sort());
    });

    it(`${sigla}: a tabela informativos mostra o mesmo (as colunas permitidas)`, async () => {
      const { data, error } = await clientes[sigla].from("informativos").select("id, titulo").in("id", idsDaMatriz());
      expect(error).toBeNull();
      const vistos = (data ?? []).map((l) => codigoDe(l.id as string)).sort();
      expect(vistos).toEqual([...esperadoPara(sigla)].sort());
    });

    it(`${sigla}: a imagem segue a linha (só quem lê o informativo lê a imagem)`, async () => {
      const { data, error } = await clientes[sigla].from("imagens_informativo").select("informativo_id").in("informativo_id", idsDaMatriz());
      expect(error).toBeNull();
      const vistos = (data ?? []).map((l) => codigoDe(l.informativo_id as string)).sort();
      const esperado = esperadoPara(sigla).filter((c) => COM_IMAGEM.includes(c));
      expect(vistos).toEqual([...esperado].sort());
    });

    it(`${sigla}: a coluna "publico" é recusada na tabela (E17), mesmo ao administrador`, async () => {
      const { error } = await clientes[sigla].from("informativos").select("publico").limit(1);
      expect(error?.code).toBe("42501");
      const { error: erroAutor } = await clientes[sigla].from("informativos").select("criado_por").limit(1);
      expect(erroAutor?.code).toBe("42501");
    });

    it(`${sigla}: não escreve direto na tabela (E18)`, async () => {
      const cliente = clientes[sigla];
      const { error: inserir } = await cliente.from("informativos").insert({ titulo: "x", texto: "y" });
      expect(inserir?.code).toBe("42501");
      const { error: alterar } = await cliente.from("informativos").update({ titulo: "invasão" }).eq("id", matriz.informativos.X2);
      expect(alterar?.code).toBe("42501");
      const { error: apagar } = await cliente.from("informativos").delete().eq("id", matriz.informativos.X2);
      expect(apagar?.code).toBe("42501");
    });
  }

  it("PEN (conta pendente, com login válido) não lê nenhum informativo, nem os gerais", async () => {
    const { data, error } = await clientes.PEN.from("informativos_leitura").select("id").in("id", idsDaMatriz());
    expect(error).toBeNull();
    expect(data).toEqual([]);
    // Controle positivo: a mesma consulta, com outra conta, devolve linhas (a massa existe).
    const { data: dePx } = await clientes.PX.from("informativos_leitura").select("id").in("id", idsDaMatriz());
    expect((dePx ?? []).length).toBeGreaterThan(0);
  });

  it("ADM lê tudo, EXP não lê nada de X, e NM e LY só leem os gerais (e o Y2, no caso do LY)", async () => {
    const leu = async (sigla: SiglaDoAtor) =>
      ((await clientes[sigla].from("informativos_leitura").select("id").in("id", idsDaMatriz())).data ?? []).map((l) => codigoDe(l.id as string));
    expect((await leu("ADM")).length).toBe(12);
    expect((await leu("EXP")).some((c) => c.startsWith("X"))).toBe(false);
    expect((await leu("NM")).every((c) => c.startsWith("G"))).toBe(true);
    expect(await leu("LY")).toContain("Y2");
    expect((await leu("LY")).some((c) => c === "X2" || c === "X3" || c === "X4")).toBe(false);
  });

  it("o visitante (sem login) é barrado na tabela, na visão e na imagem (E19)", async () => {
    for (const tabela of ["informativos", "informativos_leitura"]) {
      const { error } = await visitante.from(tabela).select("id").limit(1);
      expect(error?.code, tabela).toBe("42501");
    }
    const { error } = await visitante.from("imagens_informativo").select("informativo_id").limit(1);
    expect(error?.code).toBe("42501");
    const { error: erroFuncao } = await visitante.rpc("pode_ler_informativo", { p_ministerio: null, p_situacao: "publicado" });
    expect(erroFuncao?.code).toBe("42501");
  });

  it("a visão não traz as colunas de autoria e de marcação pública", async () => {
    const { error } = await clientes.ADM.from("informativos_leitura").select("publico").limit(1);
    expect(error?.code).toBe("42703");
    const { error: erroAutor } = await clientes.ADM.from("informativos_leitura").select("criado_por").limit(1);
    expect(erroAutor?.code).toBe("42703");
  });
});

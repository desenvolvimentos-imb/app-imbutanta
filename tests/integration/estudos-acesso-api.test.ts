// T020: a MATRIZ DE LEITURA dos estudos pela API pública (PostgREST), com sessões REAIS (login de verdade e JWT de verdade),
// contra o Supabase local. O teste do banco (097) prova a regra numa conexão só; este prova que ela também vale por onde o
// navegador e qualquer pessoa com a chave pública chegam: visão, tabela, blocos, imagens e a função de leitura dos bytes.
// Atores: ADM, líder de X e de Y, participante, ex-participante, entrante, membro de fora e a conta PENDENTE com login
// válido, mais o visitante sem login. Fonte: specs/010-estudos-texto-video-fotos/contracts/matriz-permissoes.md §3.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import {
  CODIGOS_DE_ESTUDO,
  COM_IMAGEM_ESTUDO,
  montarMatrizEstudos,
  QUEM_LE_ESTUDO,
  type CodigoDeEstudo,
  type MatrizEstudos,
  type SiglaDoAtorEstudo,
} from "../e2e/ajuda/estudos";
import { SENHA } from "../e2e/ajuda/informativos";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

const ATORES_COM_LOGIN: SiglaDoAtorEstudo[] = ["ADM", "LX", "LY", "PX", "REB", "EXP", "ENT", "NM", "PEN"];

describe("estudos: leitura pela API pública, por pessoa (matriz §3)", () => {
  const cfg = configLocal();
  let matriz: MatrizEstudos;
  const clientes = {} as Record<SiglaDoAtorEstudo, SupabaseClient>;
  const visitante = createClient(cfg.url, cfg.anon, opcoes);

  beforeAll(async () => {
    matriz = await montarMatrizEstudos();
    for (const sigla of ATORES_COM_LOGIN) {
      const cliente = createClient(cfg.url, cfg.anon, opcoes);
      const { error } = await cliente.auth.signInWithPassword({ email: matriz.atores[sigla].email, password: SENHA });
      if (error) throw error;
      clientes[sigla] = cliente;
    }
  });

  const idsDaMatriz = () => Object.values(matriz.estudos);
  const codigoDe = (id: string) => CODIGOS_DE_ESTUDO.find((c) => matriz.estudos[c] === id) as CodigoDeEstudo;
  const esperadoPara = (sigla: SiglaDoAtorEstudo): CodigoDeEstudo[] => CODIGOS_DE_ESTUDO.filter((c) => QUEM_LE_ESTUDO[c].includes(sigla));

  for (const sigla of ATORES_COM_LOGIN) {
    it(`${sigla}: a visão estudos_leitura mostra exatamente o que a matriz permite`, async () => {
      const { data, error } = await clientes[sigla].from("estudos_leitura").select("id").in("id", idsDaMatriz());
      expect(error).toBeNull();
      expect((data ?? []).map((l) => codigoDe(l.id as string)).sort()).toEqual([...esperadoPara(sigla)].sort());
    });

    it(`${sigla}: a tabela estudos mostra o mesmo (as colunas permitidas)`, async () => {
      const { data, error } = await clientes[sigla].from("estudos").select("id, titulo").in("id", idsDaMatriz());
      expect(error).toBeNull();
      expect((data ?? []).map((l) => codigoDe(l.id as string)).sort()).toEqual([...esperadoPara(sigla)].sort());
    });

    it(`${sigla}: os blocos seguem a linha (todo estudo tem ao menos um)`, async () => {
      const { data, error } = await clientes[sigla].from("blocos_estudo").select("estudo_id").in("estudo_id", idsDaMatriz());
      expect(error).toBeNull();
      expect([...new Set((data ?? []).map((l) => codigoDe(l.estudo_id as string)))].sort()).toEqual([...esperadoPara(sigla)].sort());
    });

    it(`${sigla}: as imagens seguem a linha (só quem lê o estudo lê a imagem)`, async () => {
      const { data, error } = await clientes[sigla].from("imagens_estudo").select("estudo_id").in("estudo_id", idsDaMatriz());
      expect(error).toBeNull();
      const vistos = [...new Set((data ?? []).map((l) => codigoDe(l.estudo_id as string)))].sort();
      expect(vistos).toEqual(esperadoPara(sigla).filter((c) => COM_IMAGEM_ESTUDO.includes(c)).sort());
    });

    it(`${sigla}: "criado_por" e a área de espera de imagens são recusados`, async () => {
      const { error } = await clientes[sigla].from("estudos").select("criado_por").limit(1);
      expect(error?.code).toBe("42501");
      const { error: erroPendentes } = await clientes[sigla].from("imagens_pendentes_estudo").select("id").limit(1);
      expect(erroPendentes?.code).toBe("42501");
    });

    it(`${sigla}: não escreve direto na tabela`, async () => {
      const cliente = clientes[sigla];
      const { error: inserir } = await cliente.from("estudos").insert({ titulo: "x", resumo: "y" });
      expect(inserir?.code).toBe("42501");
      const { error: alterar } = await cliente.from("estudos").update({ titulo: "invasão" }).eq("id", matriz.estudos.X2);
      expect(alterar?.code).toBe("42501");
      const { error: apagar } = await cliente.from("estudos").delete().eq("id", matriz.estudos.X2);
      expect(apagar?.code).toBe("42501");
    });

    it(`${sigla}: a função ler_imagem_estudo devolve bytes só de imagem de estudo que a pessoa lê`, async () => {
      for (const codigo of COM_IMAGEM_ESTUDO) {
        const imagem = matriz.capas[codigo] ?? matriz.imagens[codigo]?.[0];
        expect(imagem, `a massa tem uma imagem em ${codigo}`).toBeTruthy();
        const resposta = await fetch(`${cfg.url}/rest/v1/rpc/ler_imagem_estudo`, {
          method: "POST",
          headers: {
            apikey: cfg.anon,
            Authorization: `Bearer ${(await clientes[sigla].auth.getSession()).data.session?.access_token}`,
            "Content-Type": "application/json",
            Accept: "application/octet-stream",
          },
          body: JSON.stringify({ p_estudo: matriz.estudos[codigo], p_imagem: imagem, p_tamanho: "leitura" }),
        });
        const bytes = Buffer.from(await resposta.arrayBuffer());
        const deveLer = esperadoPara(sigla).includes(codigo);
        expect(bytes.length > 0, `${sigla} em ${codigo}`).toBe(deveLer);
        if (deveLer) expect(bytes.subarray(0, 3).toString("hex")).toBe("ffd8ff");
      }
    });
  }

  it("PEN (conta pendente, com login válido) não lê nenhum estudo, nem os gerais", async () => {
    const { data, error } = await clientes.PEN.from("estudos_leitura").select("id").in("id", idsDaMatriz());
    expect(error).toBeNull();
    expect(data).toEqual([]);
    // Controle positivo: a mesma consulta, com outra conta, devolve linhas (a massa existe).
    const { data: dePx } = await clientes.PX.from("estudos_leitura").select("id").in("id", idsDaMatriz());
    expect((dePx ?? []).length).toBeGreaterThan(0);
  });

  it("ADM lê tudo, EXP não lê nada de X, e NM só lê os gerais publicados e arquivados", async () => {
    const leu = async (sigla: SiglaDoAtorEstudo) =>
      ((await clientes[sigla].from("estudos_leitura").select("id").in("id", idsDaMatriz())).data ?? []).map((l) => codigoDe(l.id as string));
    expect((await leu("ADM")).length).toBe(10);
    expect((await leu("EXP")).some((c) => c.startsWith("X"))).toBe(false);
    expect((await leu("NM")).sort()).toEqual(["G2", "G3"]);
  });

  it("o visitante (sem login) é barrado em todos os objetos", async () => {
    for (const tabela of ["estudos", "estudos_leitura", "blocos_estudo", "imagens_estudo", "imagens_pendentes_estudo"]) {
      const { error } = await visitante.from(tabela).select("id").limit(1);
      expect(error?.code, tabela).toBe("42501");
    }
    const { error } = await visitante.rpc("pode_ler_estudo", { p_ministerio: null, p_situacao: "publicado" });
    expect(error?.code).toBe("42501");
    const { error: erroImagem } = await visitante.rpc("ler_imagem_estudo", {
      p_estudo: matriz.estudos.G2,
      p_imagem: matriz.capas.G2,
      p_tamanho: "leitura",
    });
    expect(erroImagem?.code).toBe("42501");
  });

  it("a visão não traz a coluna de autoria", async () => {
    const { error } = await clientes.ADM.from("estudos_leitura").select("criado_por").limit(1);
    expect(error?.code).toBe("42703");
  });
});

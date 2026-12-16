// 029 / US9: o histórico cobre TODAS as tabelas do app. Se este teste falha depois de você criar uma tabela, a mensagem diz qual e o que fazer. É o mecanismo
// que impede uma funcionalidade futura de nascer sem histórico (RF-029). Contrato: specs/029-historico-atividades/contracts/cobertura.md
import { execSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { ACOES_EXPLICITAS, COBERTURA, verificarCobertura, type TabelaDoCatalogo, type Tratamento } from "@/lib/historico/cobertura";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), servico: pega("SERVICE_ROLE_KEY") };
}

describe("cobertura do histórico x banco", () => {
  let catalogo: TabelaDoCatalogo[] = [];

  beforeAll(async () => {
    const cfg = configLocal();
    const r = await createClient(cfg.url, cfg.servico, opcoes).rpc("historico_catalogo");
    expect(r.error).toBeNull();
    catalogo = r.data as TabelaDoCatalogo[];
  });

  it("todas as tabelas do banco estão cobertas ou marcadas como não registradas, e nada sobra na lista", () => {
    expect(verificarCobertura(catalogo)).toEqual([]);
  });

  it("uma tabela nova sem linha na lista faz a verificação falhar, dizendo qual", () => {
    const falhas = verificarCobertura([...catalogo, { nome: "tabela_nova_teste", gatilhos: [] }]);
    expect(falhas).toHaveLength(1);
    expect(falhas[0]).toContain('"tabela_nova_teste"');
    expect(falhas[0]).toContain("historico_cobrir");
  });

  it("sabotagem: tirar o gatilho de uma tabela registrada faz a verificação falhar", () => {
    const sem = catalogo.map((t) => (t.nome === "estudos" ? { ...t, gatilhos: [] } : t));
    expect(verificarCobertura(sem)).toEqual([expect.stringContaining('"estudos"')]);
  });

  it("sabotagem: tabela marcada como não registrada sem motivo, ou com gatilho, é recusada", () => {
    const semMotivo: Record<string, Tratamento> = { ...COBERTURA, paises_telefone: { tratamento: "nao_registrada", motivo: " " } };
    expect(verificarCobertura(catalogo, semMotivo).join("\n")).toContain("sem motivo");
    const comGatilho = catalogo.map((t) => (t.nome === "paises_telefone" ? { ...t, gatilhos: ["historico_ins"] } : t));
    expect(verificarCobertura(comGatilho).join("\n")).toContain("tem gatilho do histórico");
  });

  it("uma tabela que sumiu do banco, mas continua na lista, faz a verificação falhar", () => {
    const falhas = verificarCobertura(catalogo.filter((t) => t.nome !== "avisos"));
    expect(falhas).toEqual([expect.stringContaining('"avisos", que não existe mais')]);
  });

  it("as ações sem tabela estão listadas com a função que as registra", () => {
    for (const [acao, como] of Object.entries(ACOES_EXPLICITAS)) expect(como.length, acao).toBeGreaterThan(10);
  });
});

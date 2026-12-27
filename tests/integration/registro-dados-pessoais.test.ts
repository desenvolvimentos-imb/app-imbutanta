// 014 / T046: o registro de dados pessoais (src/lib/meus-dados/registro.ts) confere com o banco, e o que ele diz que "entra na cópia" ENTRA.
// Se este teste falha depois de você criar uma tabela ou coluna, a mensagem diz qual e o que fazer. É o mecanismo que impede uma funcionalidade
// futura de guardar dados de pessoas sem decidir se eles entram na cópia (RF-022).
import { execSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { LOCAIS, SEM_DADOS_PESSOAIS } from "@/lib/meus-dados/registro";
import { SECOES } from "@/lib/meus-dados/secoes";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
const SENHA = "Senha1234";

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY"), servico: pega("SERVICE_ROLE_KEY") };
}

type ColunaBanco = { nome: string; tipo: string; referencia: null | "perfis" | "auth.users" };
type TabelaBanco = { nome: string; colunas: ColunaBanco[] };

/** Compara o registro com o catálogo e devolve as falhas, em português, uma por linha. Pura: o teste das sabotagens a reutiliza. */
export function verificarRegistro(tabelas: TabelaBanco[]): string[] {
  const falhas: string[] = [];
  const doBanco = new Map(tabelas.map((t) => [t.nome, t]));

  for (const t of tabelas) {
    if (!(t.nome in LOCAIS) && !(t.nome in SEM_DADOS_PESSOAIS)) {
      falhas.push(
        `A tabela "${t.nome}" não está no registro de dados pessoais. Acrescente-a em LOCAIS (guarda dado de pessoa) ou em SEM_DADOS_PESSOAIS (com o motivo), em src/lib/meus-dados/registro.ts.`,
      );
    }
    if (t.nome in SEM_DADOS_PESSOAIS) {
      for (const c of t.colunas.filter((x) => x.referencia)) {
        falhas.push(`"${t.nome}.${c.nome}" aponta para uma pessoa, então a tabela "${t.nome}" precisa estar em LOCAIS e não em SEM_DADOS_PESSOAIS.`);
      }
    }
  }

  for (const nome of [...Object.keys(LOCAIS), ...Object.keys(SEM_DADOS_PESSOAIS)]) {
    if (!doBanco.has(nome)) falhas.push(`O registro cita a tabela "${nome}", que não existe mais no banco. Remova-a de src/lib/meus-dados/registro.ts.`);
  }

  for (const [nome, local] of Object.entries(LOCAIS)) {
    const t = doBanco.get(nome);
    if (!t) continue;
    const nomesBanco = new Set(t.colunas.map((c) => c.nome));
    for (const c of t.colunas) {
      if (c.nome in local.colunas) continue;
      // Serviços externos (auth.users) têm colunas próprias; só as listadas são conferidas.
      if (!local.parcial) {
        falhas.push(`A coluna "${nome}.${c.nome}" não está classificada. Diga se entra na cópia, se não entra (com o motivo) ou se é técnica, em src/lib/meus-dados/registro.ts.`);
      }
    }
    for (const c of Object.keys(local.colunas)) {
      if (!nomesBanco.has(c)) falhas.push(`O registro classifica a coluna "${nome}.${c}", que não existe mais no banco. Remova-a de src/lib/meus-dados/registro.ts.`);
    }
    for (const c of t.colunas.filter((x) => x.referencia)) {
      if (!(c.nome in local.colunas)) continue;
      const def = local.colunas[c.nome];
      if ("tecnica" in def && c.referencia === "perfis" && !["perfil_id", "pessoa_id", "id"].includes(c.nome)) {
        falhas.push(`A coluna "${nome}.${c.nome}" aponta para uma pessoa e não pode ser "técnica". Diga se entra na cópia ou por que não entra.`);
      }
    }
  }
  return falhas;
}

describe("registro de dados pessoais x banco", () => {
  const cfg = configLocal();
  const admin = createClient(cfg.url, cfg.servico, opcoes);
  let tabelas: TabelaBanco[] = [];

  beforeAll(async () => {
    const r = await admin.rpc("locais_de_dados_pessoais");
    expect(r.error).toBeNull();
    tabelas = r.data.tabelas;
  });

  it("todas as tabelas e colunas do banco estão classificadas, e nada sobra no registro", () => {
    expect(verificarRegistro(tabelas)).toEqual([]);
  });

  it("S9: uma tabela nova com perfil_id e sem registro faz a verificação falhar, dizendo qual", () => {
    const nova: TabelaBanco = { nome: "tabela_nova_teste", colunas: [{ nome: "perfil_id", tipo: "uuid", referencia: "perfis" }] };
    const falhas = verificarRegistro([...tabelas, nova]);
    expect(falhas).toHaveLength(1);
    expect(falhas[0]).toContain('"tabela_nova_teste"');
    expect(falhas[0]).toContain("LOCAIS");
  });

  it("S10: uma coluna nova em dados_pessoais, sem classificação, faz a verificação falhar", () => {
    const copia = tabelas.map((t) =>
      t.nome === "dados_pessoais" ? { ...t, colunas: [...t.colunas, { nome: "data_nascimento", tipo: "date", referencia: null }] } : t,
    );
    const falhas = verificarRegistro(copia);
    expect(falhas).toEqual([expect.stringContaining('"dados_pessoais.data_nascimento"')]);
  });

  it("uma tabela que sumiu do banco, mas continua no registro, faz a verificação falhar", () => {
    const falhas = verificarRegistro(tabelas.filter((t) => t.nome !== "aptidoes"));
    expect(falhas).toEqual([expect.stringContaining('"aptidoes", que não existe mais')]);
  });

  it("uma tabela com chave para pessoa colocada em SEM_DADOS_PESSOAIS é recusada", () => {
    const copia = tabelas.map((t) => (t.nome === "ministerios" ? { ...t, colunas: [...t.colunas, { nome: "responsavel_id", tipo: "uuid", referencia: "perfis" as const }] } : t));
    expect(verificarRegistro(copia).join("\n")).toContain("precisa estar em LOCAIS");
  });
});

// ---- Cobertura: o que o registro diz que ENTRA realmente entra na cópia ------------------------------------------------------------------------
// Para cada tabela com coluna "entra", qual lista de `meus_dados()` deve trazer linhas. Tabela nova com coluna "entra" sem entrada aqui FALHA: o teste
// obriga quem a criou a ligar a tabela à resposta de `meus_dados()`.
const ONDE_ENTRA: Record<string, [string, string | null]> = {
  "auth.users": ["conta", null],
  perfis: ["conta", null],
  dados_pessoais: ["conta", null],
  downloads_meus_dados: ["conta", null],
  participacoes_ministerio: ["ministerios", "participacoes"],
  pedidos_entrada_ministerio: ["ministerios", "pedidos"],
  vagas_escala: ["escalas", "vagas"],
  respostas_escala: ["escalas", "respostas"],
  pedidos_troca: ["escalas", "trocas"],
  respostas_disponibilidade: ["disponibilidade", "respostas"],
  observacoes_disponibilidade: ["disponibilidade", "observacoes"],
  tentativas_quiz: ["quiz", "tentativas"],
  conclusoes_estudo: ["progresso", "conclusoes"],
  avisos: ["conteudos", "avisos"],
  estudos: ["conteudos", "estudos"],
  quizzes: ["conteudos", "quizzes"],
  reacoes_evento: ["agenda", "reacoes"],
  presencas_evento: ["agenda", "presencas"],
  eventos: ["agenda", "eventos"],
  folhas_culto: ["agenda", "cultos"],
  momentos_culto: ["agenda", "cultos"],
  notificacoes: ["notificacoes", "notificacoes"],
  preferencias_notificacao: ["preferencias_notificacoes", "preferencias"],
  configuracoes_notificacao: ["preferencias_notificacoes", null],
  aparelhos_notificacao: ["aparelhos_notificacoes", "aparelhos"],
  historico_atividades: ["atividades", "registros"],
  biblia_consentimentos: ["biblia", null],
  // T051: `meus_dados()` traz posição (objeto), versão padrão e marcações da própria pessoa.
  biblia_estado_pessoal: ["biblia", "posicao"],
  biblia_marcacoes: ["biblia", "marcacoes"],
};

describe("cobertura da cópia", () => {
  const cfg = configLocal();
  const admin = createClient(cfg.url, cfg.servico, opcoes);
  const tag = `${Date.now()}${Math.floor(Math.random() * 100)}`;
  const ids: string[] = [];
  let resposta: Record<string, Record<string, unknown>>;

  async function conta(nome: string) {
    const email = `cob.${nome}.${tag}@teste.local`;
    const { data, error } = await admin.auth.admin.createUser({
      email, password: SENHA, email_confirm: true,
      user_metadata: { nome: `Pessoa ${nome} ${tag}`, sexo: "masculino", telefone: "+5511956730002", telefone_pais: "BR", maioridade: true },
    });
    if (error) throw error;
    ids.push(data.user.id);
    await admin.from("perfis").update({ situacao: "aprovado" }).eq("id", data.user.id);
    return { id: data.user.id, email };
  }
  const ok = <T,>(r: { data: T; error: unknown }) => {
    expect(r.error).toBeNull();
    return r.data as NonNullable<T>;
  };

  beforeAll(async () => {
    const p = await conta("p");
    const q = await conta("q");
    const min = ok(await admin.from("ministerios").insert({ nome: `Cobertura ${tag}`, descricao: "" }).select("id").single()).id as string;
    await admin.from("participacoes_ministerio").insert([
      { ministerio_id: min, perfil_id: p.id, papel: "participante" },
      { ministerio_id: min, perfil_id: q.id, papel: "lider" },
    ]);
    await admin.from("pedidos_entrada_ministerio").insert({ ministerio_id: (ok(await admin.from("ministerios").insert({ nome: `Cobertura B ${tag}`, descricao: "" }).select("id").single()).id as string), perfil_id: p.id });
    const fn = ok(await admin.from("funcoes_ministerio").insert({ ministerio_id: min, nome: "Voz" }).select("id").single()).id as string;
    const esc = ok(await admin.from("escalas").insert({ ministerio_id: min, evento: "Culto", data: "2027-01-10", horario: "19:00", situacao: "publicada" }).select("id").single()).id as string;
    const vagas = ok(await admin.from("vagas_escala").insert([
      { escala_id: esc, funcao_id: fn, rotulo: "Voz 1", perfil_id: p.id, ordem: 0 },
      { escala_id: esc, funcao_id: fn, rotulo: "Voz 2", perfil_id: q.id, ordem: 1 },
    ]).select("id, perfil_id"));
    await admin.from("respostas_escala").insert({ escala_id: esc, perfil_id: p.id, resposta: "confirmado" });
    await admin.from("pedidos_troca").insert({ vaga_id: vagas.find((v) => v.perfil_id === p.id)!.id, escala_id: esc, solicitante_id: p.id, indicada_id: q.id });
    const cons = ok(await admin.from("consultas_disponibilidade").insert({ ministerio_id: min, titulo: "Consulta cobertura" }).select("id").single()).id as string;
    const dt = ok(await admin.from("datas_consulta").insert({ consulta_id: cons, ministerio_id: min, data: "2027-02-07" }).select("id").single()).id as string;
    await admin.from("respostas_disponibilidade").insert({ data_id: dt, perfil_id: p.id, resposta: "disponivel", preenchida_por: q.id });
    await admin.from("observacoes_disponibilidade").insert({ consulta_id: cons, perfil_id: p.id, texto: "Obs" });
    const est = ok(await admin.from("estudos").insert({ titulo: "Estudo cobertura", resumo: "r", criado_por: p.id }).select("id").single()).id as string;
    const quiz = ok(await admin.from("quizzes").insert({ estudo_id: est, criado_por: p.id }).select("id").single()).id as string;
    await admin.from("tentativas_quiz").insert({ id: crypto.randomUUID(), quiz_id: quiz, pessoa_id: p.id, versao: crypto.randomUUID(), acertos: 1, total: 2 });
    await admin.from("conclusoes_estudo").insert({ estudo_id: est, pessoa_id: p.id });
    const evt = ok(await admin.from("eventos").insert({ titulo: "Evento cobertura", tipo: "reuniao", primeira_data: "2027-03-01", criado_por: p.id }).select("id").single()).id as string;
    const ocr = ok(await admin.from("ocorrencias_evento").insert({ evento_id: evt, data: "2027-03-01", hora_inicio: "19:00" }).select("id").single()).id as string;
    await admin.from("reacoes_evento").insert({ ocorrencia_id: ocr, perfil_id: p.id, emoji: "amei" });
    await admin.from("presencas_evento").insert({ ocorrencia_id: ocr, perfil_id: p.id, resposta: "vou" });
    ok(await admin.from("folhas_culto").insert({ ocorrencia_id: ocr, pregador_id: p.id }).select("ocorrencia_id").single());
    ok(await admin.from("momentos_culto").insert({ ocorrencia_id: ocr, ordem: 1, titulo: "Oferta", responsavel_id: p.id }).select("id").single());
    await admin.from("avisos").insert({ titulo: "Notificação cobertura", texto: "t", criado_por: p.id });
    await admin.from("downloads_meus_dados").insert({ perfil_id: p.id, formato: "leitura" });
    await admin.from("notificacoes").insert({ perfil_id: p.id, categoria: "avisos", tipo: "aviso_novo", dados: {}, link: "/avisos", chave: `cob-${tag}` });
    await admin.from("preferencias_notificacao").insert({ perfil_id: p.id, categoria: "estudos", canal: "app", ligado: false });
    await admin.from("configuracoes_notificacao").insert({ perfil_id: p.id, lembrete_escala: "vespera" });
    await admin.from("aparelhos_notificacao").insert({ perfil_id: p.id, nome: "Chrome no Windows", endpoint: `https://push.exemplo.test/${tag}`, chave_p256dh: "x", chave_auth: "y" });

    // Bíblia (030): estado e marcação fictícios da pessoa (a API pública não escreve nessas tabelas; semeadas como dono do banco).
    const banco = execSync("docker ps --format '{{.Names}}' | grep supabase_db | head -1", { encoding: "utf8" }).trim();
    const psql = (c: string) => execSync(`docker exec ${banco} psql -U postgres -v ON_ERROR_STOP=1 -c "${c}"`, { stdio: "ignore" });
    psql(`insert into public.biblia_estado_pessoal (pessoa_id, versao_padrao, preferencia_momento, preferencia_sequencia, preferencia_operacao, posicao_versao, posicao_livro, posicao_capitulo, posicao_momento, posicao_sequencia, posicao_operacao) values ('${p.id}', 'versao-ficticia', now(), 1, gen_random_uuid(), 'versao-ficticia', 'livro-a', 1, now(), 2, gen_random_uuid())`);
    psql(`insert into public.biblia_marcacoes (pessoa_id, versao, livro, capitulo, versiculo, marcada, momento, sequencia, operacao_id, revisao) values ('${p.id}', 'versao-ficticia', 'livro-a', 1, 1, true, now(), 3, gen_random_uuid(), 1)`);
    psql(`insert into public.biblia_consentimentos (perfil_id, decisao, versao_do_aviso) values ('${p.id}', 'aceito', 1)`);

    const c = createClient(cfg.url, cfg.anon, opcoes);
    expect((await c.auth.signInWithPassword({ email: p.email, password: SENHA })).error).toBeNull();
    // Histórico (029): uma atividade feita pela própria pessoa (a entrada no app), para a seção "atividades" vir com dado.
    ok(await c.rpc("historico_registrar_entrada", { p_aparelho: "computador" }));
    resposta = ok(await c.rpc("meus_dados")) as typeof resposta;
  });

  afterAll(async () => {
    for (const id of ids) await admin.auth.admin.deleteUser(id);
    await admin.from("ministerios").delete().like("nome", `Cobertura%${tag}`);
    await admin.from("eventos").delete().eq("titulo", "Evento cobertura");
  });

  it("toda tabela com coluna 'entra' está ligada a uma lista de meus_dados()", () => {
    const comEntra = Object.entries(LOCAIS).filter(([, l]) => Object.values(l.colunas).some((c) => "entra" in c && c.entra));
    for (const [tabela, local] of comEntra) {
      expect(ONDE_ENTRA[tabela], `A tabela "${tabela}" entra na cópia mas não está ligada a uma lista de meus_dados(). Acrescente-a em meus_dados() e a este mapa.`).toBeDefined();
      expect(ONDE_ENTRA[tabela][0], tabela).toBe(local.secao);
    }
  });

  it("cada seção e cada lista do registro vem com dados para uma pessoa que tem dados em todos os locais", () => {
    for (const secao of SECOES) expect(resposta[secao.id], secao.id).toBeDefined();
    for (const [tabela, [secao, lista]] of Object.entries(ONDE_ENTRA)) {
      const bloco = resposta[secao];
      if (lista === null) expect(Object.keys(bloco).length, `${tabela} → ${secao}`).toBeGreaterThan(0);
      else {
        const v = bloco[lista];
        expect(Array.isArray(v) ? v.length : v ? 1 : 0, `${tabela} → ${secao}.${lista}`).toBeGreaterThan(0);
      }
    }
  });

  it("S12: se uma seção do registro sumir da resposta, o teste percebe", () => {
    const sem = { ...resposta } as Record<string, unknown>;
    delete sem.quiz;
    expect(SECOES.every((s) => sem[s.id] !== undefined)).toBe(false);
  });
});

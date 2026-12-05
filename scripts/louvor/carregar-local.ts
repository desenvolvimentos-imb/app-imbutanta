// Modo 2 da execução local (research.md, decisão 9): carrega o MESMO arquivo de dados no Supabase
// LOCAL, para ver as escalas, o relatório e a conferência nas telas do app. Cria contas de mentira
// (`@teste.local`, senha pública do seed) com os nomes do arquivo, SÓ no banco local. Recusa rodar
// se o endereço do Supabase não for 127.0.0.1/localhost, ANTES de qualquer chamada.
//   npm run louvor:carregar-local -- dados-locais/2026-11.json
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { rotuloDoMes } from "../../src/lib/louvor/mes";
import { ErroArquivoLocal, arquivoParaRetrato, lerArquivoLocal } from "./arquivo-para-retrato";
import { ErroDestino, validarCaminhoEntrada, validarDestinoLocal } from "./destino-local";

const SENHA_PUBLICA_DO_SEED = "Senha1234";
const ID_DO_LUCAS = "11111111-1111-1111-1111-111111111102"; // lider@teste.local no seed

/** Endereço e chave de serviço do Supabase local (variáveis de ambiente servem aos testes do script). */
function configuracao(): { url: string; chave: string } {
  if (process.env.LOUVOR_API_URL) return { url: process.env.LOUVOR_API_URL, chave: process.env.LOUVOR_SERVICE_KEY ?? "" };
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), chave: pega("SERVICE_ROLE_KEY") };
}

function falhou(erro: { message: string } | null, onde: string) {
  if (erro) throw new Error(`Falha ao carregar (${onde}): ${erro.message}`);
}

async function principal() {
  const argumento = process.argv[2];
  if (!argumento) {
    console.error("Informe o arquivo: npm run louvor:carregar-local -- dados-locais/2026-11.json");
    process.exit(1);
  }
  // 1) A trava vem primeiro: nada é lido nem enviado se o destino não for o Supabase local.
  const cfg = configuracao();
  const url = validarDestinoLocal(cfg.url);

  const raiz = process.cwd();
  const arquivo = lerArquivoLocal(JSON.parse(readFileSync(validarCaminhoEntrada(argumento, raiz), "utf8")));
  const { dados } = arquivoParaRetrato(arquivo);

  const admin = createClient(url, cfg.chave, { auth: { persistSession: false, autoRefreshToken: false } });
  const nomeDoMinisterio = `Louvor local ${arquivo.mes}`;
  const { data: existente } = await admin.from("ministerios").select("id").eq("nome", nomeDoMinisterio).maybeSingle();
  if (existente) {
    console.error(`"${nomeDoMinisterio}" já foi carregado. Para recomeçar: npx supabase db reset.`);
    process.exit(1);
  }

  // 2) Ministério com as regras do Louvor e o líder do seed
  const { data: m, error: erroM } = await admin.from("ministerios").insert({ nome: nomeDoMinisterio, descricao: "Dados locais (nunca versionados)" }).select("id").single();
  falhou(erroM, "ministério");
  const ministerio = m!.id as string;
  const regras = await admin.rpc("semear_regras_louvor", { p_ministerio: ministerio });
  falhou(regras.error, "regras");
  const { data: lucas } = await admin.from("perfis").select("id").eq("id", ID_DO_LUCAS).maybeSingle();
  if (lucas) await admin.from("participacoes_ministerio").insert({ ministerio_id: ministerio, perfil_id: ID_DO_LUCAS, papel: "lider" });

  // 3) Funções
  const { data: funcoes, error: erroF } = await admin.from("funcoes_ministerio")
    .insert(dados.funcoes.map((f) => ({ ministerio_id: ministerio, nome: f.nome }))).select("id, nome");
  falhou(erroF, "funções");
  const funcaoReal = new Map(dados.funcoes.map((f) => [f.id, funcoes!.find((x) => x.nome === f.nome)!.id as string]));

  // 4) Contas de mentira e participações
  const pessoaReal = new Map<string, string>();
  let n = 0;
  for (const p of dados.pessoas) {
    n++;
    const { data, error } = await admin.auth.admin.createUser({
      email: `louvor-local-${arquivo.mes}-${String(n).padStart(2, "0")}@teste.local`,
      password: SENHA_PUBLICA_DO_SEED, email_confirm: true, user_metadata: { nome: p.nome },
    });
    falhou(error, "contas");
    pessoaReal.set(p.id, data.user!.id);
    await admin.from("perfis").update({ situacao: "aprovado", papel: "membro" }).eq("id", data.user!.id);
  }
  const pessoa = (id: string) => pessoaReal.get(id)!;
  const funcao = (id: string) => funcaoReal.get(id)!;
  const inserir = async (tabela: string, linhas: Record<string, unknown>[]) => {
    if (linhas.length === 0) return;
    const { error } = await admin.from(tabela).insert(linhas);
    falhou(error, tabela);
  };

  await inserir("participacoes_ministerio", dados.pessoas.map((p) => ({ ministerio_id: ministerio, perfil_id: pessoa(p.id), papel: "participante" })));
  await inserir("aptidoes", dados.pessoas.flatMap((p) => p.aptidoes.map((a) => ({ funcao_id: funcao(a.funcaoId), perfil_id: pessoa(p.id), tipo: a.tipo }))));
  await inserir("dados_pessoais", dados.pessoas.filter((p) => p.sexo).map((p) => ({ perfil_id: pessoa(p.id), sexo: p.sexo })));
  await inserir("sexos_participantes", dados.pessoas.filter((p) => p.sexo).map((p) => ({ ministerio_id: ministerio, perfil_id: pessoa(p.id), sexo: p.sexo })));

  // 5) Grupos, dependências e exceções de acúmulo
  for (const g of dados.grupos) {
    const { data: grupo, error } = await admin.from("grupos_familiares").insert({ ministerio_id: ministerio, nome: g.nome }).select("id").single();
    falhou(error, "grupos");
    await inserir("integrantes_grupo", g.integrantes.map((i) => ({ grupo_id: grupo!.id, ministerio_id: ministerio, perfil_id: pessoa(i) })));
  }
  await inserir("dependencias_pessoas", dados.dependencias.map((d) => ({ ministerio_id: ministerio, dependente_id: pessoa(d.dependenteId), requerida_id: pessoa(d.requeridaId) })));
  await inserir("excecoes_acumulo", dados.excecoesAcumulo.map((e) => {
    const [a, b] = [funcao(e.funcaoA), funcao(e.funcaoB)].sort();
    return { ministerio_id: ministerio, perfil_id: pessoa(e.pessoaId), funcao_a: a, funcao_b: b };
  }));

  // 6) Consultas de disponibilidade e respostas
  for (const [i, c] of dados.consultas.entries()) {
    const { data: consulta, error } = await admin.from("consultas_disponibilidade")
      .insert({ ministerio_id: ministerio, titulo: c.titulo, fechada: !arquivo.consultas[i].aberta }).select("id").single();
    falhou(error, "consultas");
    const { data: datas, error: erroD } = await admin.from("datas_consulta")
      .insert(c.datas.map((d) => ({ consulta_id: consulta!.id, ministerio_id: ministerio, data: d.data }))).select("id, data");
    falhou(erroD, "datas");
    await inserir("respostas_disponibilidade", c.datas.flatMap((d) =>
      Object.entries(d.respostas).map(([quem, resposta]) => ({
        data_id: datas!.find((x) => x.data === d.data)!.id, perfil_id: pessoa(quem), resposta,
      }))));
  }

  // 7) Escalas que já existem no mês e restrições do mês
  for (const e of dados.escalas) {
    const { data: escala, error } = await admin.from("escalas")
      .insert({ ministerio_id: ministerio, evento: "Culto", data: e.data, horario: "19:00", situacao: e.situacao }).select("id").single();
    falhou(error, "escalas");
    await inserir("vagas_escala", e.vagas.map((v, ordem) => ({
      escala_id: escala!.id, funcao_id: funcao(v.funcaoId), rotulo: v.rotulo, perfil_id: v.pessoaId ? pessoa(v.pessoaId) : null, ordem: ordem + 1,
    })));
  }
  await inserir("restricoes_mes", dados.restricoesMes.map((r) => ({
    ministerio_id: ministerio, mes: dados.mes, tipo: r.tipo, perfil_id: pessoa(r.pessoaId),
    funcao_id: "funcaoId" in r ? funcao(r.funcaoId) : null,
    datas: r.tipo === "funcao_em_datas" ? r.datas : [],
    limite_preferido: r.tipo === "limite_participacoes" ? r.limitePreferido : null,
    limite_maximo: r.tipo === "limite_participacoes" ? r.limiteMaximo : null,
  })));

  console.log(`Carregado no Supabase local: ministério "${nomeDoMinisterio}" (${rotuloDoMes(dados.mes)}), ${dados.pessoas.length} pessoas.`);
  console.log("Entre no app como lider@teste.local (senha do seed) e abra o ministério para gerar e conferir.");
}

principal().catch((e) => {
  if (e instanceof ErroDestino || e instanceof ErroArquivoLocal) {
    console.error(e.message);
    process.exit(1);
  }
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});

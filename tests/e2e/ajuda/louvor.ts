// Ajuda para os testes da geração de escalas do Louvor (005): monta, pelo cliente administrativo do
// Supabase LOCAL, um ministério de teste com regras de geração e participantes FICTÍCIOS.
// (O nome não contém "Louvor", para não aparecer nas buscas por esse ministério nos outros testes.)
import { clienteAdmin } from "./admin";
import { criarPessoa, ID_LUCAS } from "./disponibilidade";

export { ID_LUCAS };

export type PessoaDeTeste = { id: string; nome: string; email: string };

export const FUNCOES_DO_LOUVOR = ["Áudio", "Ministro de Louvor", "Vocal", "Vocal 3", "Teclado", "Bateria", "Baixo", "Guitarra", "Violão"];

/**
 * Cria um ministério com as regras do Louvor, o Lucas (lider@teste.local) como líder e `quantidade`
 * participantes ("Pessoa A", "Pessoa B"...) com as 9 funções do modelo cadastradas.
 */
export async function criarLouvorDeTeste(quantidade = 4) {
  const admin = clienteAdmin();
  const sufixo = `${Date.now()}${Math.floor(Math.random() * 100)}`;
  const { data: m, error } = await admin.from("ministerios").insert({ nome: `Teste Geração ${sufixo}`, descricao: "" }).select("id").single();
  if (error || !m) throw error ?? new Error("ministério não criado");
  const rpc = await admin.rpc("semear_regras_louvor", { p_ministerio: m.id });
  if (rpc.error) throw rpc.error;

  const letras = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  const pessoas: PessoaDeTeste[] = [];
  for (let i = 0; i < quantidade; i++) pessoas.push(await criarPessoa(`Pessoa${letras[i]}`, sufixo, { comSexo: false }));
  await admin.from("participacoes_ministerio").insert([
    { ministerio_id: m.id, perfil_id: ID_LUCAS, papel: "lider" },
    ...pessoas.map((p) => ({ ministerio_id: m.id, perfil_id: p.id, papel: "participante" })),
  ]);

  const { data: funcoes, error: erroFuncoes } = await admin
    .from("funcoes_ministerio")
    .insert(FUNCOES_DO_LOUVOR.map((nome) => ({ ministerio_id: m.id, nome })))
    .select("id, nome");
  if (erroFuncoes || !funcoes) throw erroFuncoes ?? new Error("funções não criadas");
  const funcaoId = (nome: string) => funcoes.find((f) => f.nome === nome)!.id as string;

  return { ministerioId: m.id as string, sufixo, pessoas, funcaoId, admin };
}

/** Marca aptidões (principal) de uma pessoa nas funções informadas. */
export async function darAptidoes(admin: ReturnType<typeof clienteAdmin>, pessoaId: string, funcaoIds: string[]) {
  const { error } = await admin.from("aptidoes").insert(funcaoIds.map((f) => ({ funcao_id: f, perfil_id: pessoaId, tipo: "principal" })));
  if (error) throw error;
}

/**
 * Os domingos de um mês futuro (sempre depois de hoje e todos no mesmo mês), "AAAA-MM-DD".
 * `meses` conta a partir do mês atual: 1 = mês seguinte (padrão), 2 = daqui a dois meses.
 */
export function domingosDoProximoMes(meses = 1): string[] {
  const hoje = new Date(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date()) + "T12:00:00Z");
  const total = hoje.getUTCMonth() + meses;
  const ano = hoje.getUTCFullYear() + Math.floor(total / 12);
  const mes = total % 12;
  const datas: string[] = [];
  for (let dia = 1; dia <= 31; dia++) {
    const d = new Date(Date.UTC(ano, mes, dia, 12));
    if (d.getUTCMonth() !== mes) break;
    if (d.getUTCDay() === 0) datas.push(d.toISOString().slice(0, 10));
  }
  return datas;
}

/**
 * Cria uma consulta de disponibilidade com as datas dadas. `respostas[pessoaId]` lista, por data, a
 * resposta ("D" disponível, "I" indisponível, "-" sem resposta), na ordem das datas.
 */
export async function criarConsultaDeTeste(
  admin: ReturnType<typeof clienteAdmin>, ministerioId: string, titulo: string, datas: string[],
  respostas: Record<string, string>,
) {
  const { data: consulta, error } = await admin.from("consultas_disponibilidade")
    .insert({ ministerio_id: ministerioId, titulo }).select("id").single();
  if (error || !consulta) throw error ?? new Error("consulta não criada");
  const { data: linhas, error: erroDatas } = await admin.from("datas_consulta")
    .insert(datas.map((data) => ({ consulta_id: consulta.id, ministerio_id: ministerioId, data }))).select("id, data");
  if (erroDatas || !linhas) throw erroDatas ?? new Error("datas não criadas");
  const idDaData = (data: string) => linhas.find((l) => l.data === data)!.id as string;
  const registros = Object.entries(respostas).flatMap(([pessoa, padrao]) =>
    datas.flatMap((data, i) => (padrao[i] === "D" || padrao[i] === "I"
      ? [{ data_id: idDaData(data), perfil_id: pessoa, resposta: padrao[i] === "D" ? "disponivel" : "indisponivel" }] : [])));
  if (registros.length > 0) {
    const { error: erroRespostas } = await admin.from("respostas_disponibilidade").insert(registros);
    if (erroRespostas) throw erroRespostas;
  }
  return { consultaId: consulta.id as string, idDaData };
}

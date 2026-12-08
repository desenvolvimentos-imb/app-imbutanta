// Ajuda para os testes dos informativos (007): cria pessoas, ministérios e informativos pelo cliente
// administrativo do Supabase LOCAL, sem passar pela interface. Só dados fictícios (ADR 0010).
// Também serve aos testes de integração (`tests/integration`), por isso não importa o Playwright.
import { clienteAdmin } from "./admin";
import { emailNovo, SENHA } from "./email";
import { DADOS_META } from "./dados-pessoais";

export { SENHA };

/**
 * JPEG de verdade de 8x8 pixels (632 bytes), que o navegador consegue decodificar: um JPEG só com a
 * assinatura passaria nas restrições do banco, mas a tela o trataria como imagem quebrada.
 */
const JPEG_HEX = "ffd8ffe000104a46494600010100000100010000ffdb004300100b0c0e0c0a100e0d0e1211101318281a181616183123251d283a333d3c3933383740485c4e404457453738506d51575f626768673e4d71797064785c656763ffdb0043011112121815182f1a1a2f634238426363636363636363636363636363636363636363636363636363636363636363636363636363636363636363636363636363ffc00011080008000803012200021101031101ffc4001f0000010501010101010100000000000000000102030405060708090a0bffc400b5100002010303020403050504040000017d01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9faffc4001f0100030101010101010101010000000000000102030405060708090a0bffc400b51100020102040403040705040400010277000102031104052131061241510761711322328108144291a1b1c109233352f0156272d10a162434e125f11718191a262728292a35363738393a434445464748494a535455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9faffda000c03010002110311003f00c4a28a2bd7380fffd9";
export function jpegMinimo(): Buffer {
  return Buffer.from(JPEG_HEX, "hex");
}
const JPEG_PARA_BYTEA = `\\x${JPEG_HEX}`;

/** Data de hoje + N dias em São Paulo, "AAAA-MM-DD". */
export function diaEm(dias: number) {
  const d = new Date(Date.now() + dias * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);
}

/**
 * Apaga TODOS os informativos (e, em cascata, as imagens) do banco local. Os testes de tela partilham o
 * mesmo banco e cada um monta a própria massa; sem limpar, os informativos de execuções anteriores enchem
 * a lista (que mostra 20 por vez) e escondem os do teste atual. Nunca roda em produção: só no Supabase local.
 */
export async function limparInformativos() {
  const { error } = await clienteAdmin().from("informativos").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  if (error) throw error;
}

/** Instante (texto ISO) de N dias atrás, às 15h UTC (meio da manhã em São Paulo: longe da virada do dia). */
export function haDias(dias: number) {
  const d = new Date();
  d.setUTCHours(15, 0, 0, 0);
  return new Date(d.getTime() - dias * 24 * 60 * 60 * 1000).toISOString();
}

export type Pessoa = { id: string; nome: string; email: string };
export type SituacaoDaConta = "pendente" | "aprovado" | "recusado" | "acesso_removido";

export async function criarPessoa(
  prefixo: string,
  sufixo: string,
  opcoes: { situacao?: SituacaoDaConta; administrador?: boolean } = {},
): Promise<Pessoa> {
  const admin = clienteAdmin();
  const nome = `${prefixo} ${sufixo}`;
  const email = emailNovo(prefixo.toLowerCase());
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: SENHA,
    email_confirm: true,
    user_metadata: { ...DADOS_META, nome },
  });
  if (error) throw error;
  const { situacao = "aprovado", administrador = false } = opcoes;
  if (situacao !== "pendente") {
    await admin.from("perfis").update({ situacao }).eq("id", data.user.id);
  }
  if (administrador) await admin.from("perfis").update({ papel: "administrador" }).eq("id", data.user.id);
  return { id: data.user.id, nome, email };
}

export async function criarMinisterio(nome: string, opcoes: { ativo?: boolean } = {}): Promise<{ id: string; nome: string }> {
  const admin = clienteAdmin();
  const { data, error } = await admin.from("ministerios").insert({ nome, descricao: "" }).select("id").single();
  if (error || !data) throw error ?? new Error("ministério não criado");
  if (opcoes.ativo === false) {
    await admin.from("ministerios").update({ ativo: false, desativado_em: new Date().toISOString() }).eq("id", data.id);
  }
  return { id: data.id as string, nome };
}

export async function vincular(perfilId: string, ministerioId: string, papel: "lider" | "participante") {
  const { error } = await clienteAdmin()
    .from("participacoes_ministerio")
    .insert({ ministerio_id: ministerioId, perfil_id: perfilId, papel });
  if (error) throw error;
}

export type InformativoDireto = {
  /** `null` = informativo geral. */
  ministerioId: string | null;
  situacao?: "rascunho" | "publicado" | "arquivado";
  titulo: string;
  texto?: string;
  fixado?: boolean;
  publico?: boolean;
  /** "AAAA-MM-DD". */
  validade?: string | null;
  /** Instante ISO; padrão: agora (publicado/arquivado) ou nulo (rascunho). */
  publicadoEm?: string | null;
  comImagem?: boolean;
  imagemAlt?: string;
  criadoPor?: string | null;
};

/** Cria um informativo direto no banco (como dono), com ou sem imagem. Devolve o id. */
export async function criarInformativoDireto(dados: InformativoDireto): Promise<string> {
  const admin = clienteAdmin();
  const situacao = dados.situacao ?? "publicado";
  const publicadoEm = situacao === "rascunho" ? null : (dados.publicadoEm ?? new Date().toISOString());
  const { data, error } = await admin
    .from("informativos")
    .insert({
      ministerio_id: dados.ministerioId,
      titulo: dados.titulo,
      texto: dados.texto ?? "Conteúdo fictício de teste.",
      situacao,
      fixado: dados.fixado ?? false,
      publico: dados.publico ?? false,
      validade: dados.validade ?? null,
      publicado_em: publicadoEm,
      imagem_alt: dados.comImagem ? (dados.imagemAlt ?? `Descrição fictícia da imagem de ${dados.titulo}`) : null,
      imagem_versao: dados.comImagem ? new Date().toISOString() : null,
      criado_por: dados.criadoPor ?? null,
    })
    .select("id")
    .single();
  if (error || !data) throw error ?? new Error("informativo não criado");
  if (dados.comImagem) {
    const { error: erroImagem } = await admin
      .from("imagens_informativo")
      .insert({ informativo_id: data.id, leitura: JPEG_PARA_BYTEA, miniatura: JPEG_PARA_BYTEA });
    if (erroImagem) throw erroImagem;
  }
  return data.id as string;
}

// ===== A matriz de permissões (contracts/matriz-permissoes.md §1 e §2), com contas de verdade =====

export const ATORES_DA_MATRIZ = ["ADM", "LX", "LY", "LXY", "PX", "REB", "EXP", "ENT", "NM", "PY", "PEN", "REC"] as const;
export type SiglaDoAtor = (typeof ATORES_DA_MATRIZ)[number];
export const CODIGOS_DE_INFORMATIVO = ["G1", "G2", "G3", "G4", "X1", "X2", "X3", "X4", "Y1", "Y2", "Z1", "Z3"] as const;
export type CodigoDeInformativo = (typeof CODIGOS_DE_INFORMATIVO)[number];

export type Matriz = {
  sufixo: string;
  atores: Record<SiglaDoAtor, Pessoa>;
  ministerios: { X: { id: string; nome: string }; Y: { id: string; nome: string }; Z: { id: string; nome: string } };
  informativos: Record<CodigoDeInformativo, string>;
  titulos: Record<CodigoDeInformativo, string>;
};

/**
 * Monta no banco local os 12 atores da matriz que têm conta (ANO é só o visitante sem login), os
 * ministérios X e Y (ativos) e Z (desativado) e os 12 informativos G1..G4, X1..X4, Y1, Y2, Z1, Z3 com as
 * situações, validades e imagens da §2. As datas são relativas a hoje (nada de data fixa).
 */
export async function montarMatriz(): Promise<Matriz> {
  const admin = clienteAdmin();
  const sufixo = `${Date.now()}${Math.floor(Math.random() * 100)}`;

  const [ADM, LX, LY, LXY, PX, REB, EXP, ENT, NM, PY, PEN, REC] = await Promise.all([
    criarPessoa("Adm", sufixo, { administrador: true }),
    criarPessoa("Lx", sufixo),
    criarPessoa("Ly", sufixo),
    criarPessoa("Lxy", sufixo),
    criarPessoa("Px", sufixo),
    criarPessoa("Reb", sufixo),
    criarPessoa("Exp", sufixo),
    criarPessoa("Ent", sufixo),
    criarPessoa("Nm", sufixo),
    criarPessoa("Py", sufixo),
    criarPessoa("Pen", sufixo, { situacao: "pendente" }),
    criarPessoa("Rec", sufixo),
  ]);
  const atores = { ADM, LX, LY, LXY, PX, REB, EXP, ENT, NM, PY, PEN, REC };

  const [X, Y, Z] = await Promise.all([
    criarMinisterio(`Ministério X ${sufixo}`),
    criarMinisterio(`Ministério Y ${sufixo}`),
    criarMinisterio(`Ministério Z ${sufixo}`),
  ]);

  // Vínculos. EXP participou e saiu depois que os informativos foram publicados (a participação é
  // removida no fim); ENT entra depois; PEN tem participação mas a conta é pendente; REC consta
  // como líder de X mas perde o acesso (depois, para o gatilho de "último líder" não impedir).
  await vincular(LX.id, X.id, "lider");
  await vincular(LXY.id, X.id, "lider");
  await vincular(REC.id, X.id, "lider");
  await vincular(PX.id, X.id, "participante");
  await vincular(REB.id, X.id, "participante");
  await vincular(EXP.id, X.id, "participante");
  await vincular(PEN.id, X.id, "participante");
  await vincular(LY.id, Y.id, "lider");
  await vincular(LXY.id, Y.id, "lider");
  await vincular(PY.id, Y.id, "participante");

  const publicadoHaDias = (n: number) => haDias(n);
  const ontem = diaEm(-1);
  const criar = (
    codigo: CodigoDeInformativo,
    ministerioId: string | null,
    dados: Partial<InformativoDireto>,
  ): Promise<[CodigoDeInformativo, string, string]> => {
    const titulo = `Informativo ${codigo} ${sufixo}`;
    return criarInformativoDireto({ ministerioId, titulo, criadoPor: ADM.id, ...dados }).then((id) => [codigo, id, titulo]);
  };

  const criados = await Promise.all([
    criar("G1", null, { situacao: "rascunho", comImagem: true }),
    criar("G2", null, { situacao: "publicado", fixado: true, publicadoEm: publicadoHaDias(2), comImagem: true }),
    criar("G3", null, { situacao: "arquivado", publicadoEm: publicadoHaDias(20) }),
    criar("G4", null, { situacao: "publicado", validade: ontem, publicadoEm: publicadoHaDias(15) }),
    criar("X1", X.id, { situacao: "rascunho", comImagem: true }),
    criar("X2", X.id, { situacao: "publicado", fixado: true, publicadoEm: publicadoHaDias(9), comImagem: true }),
    criar("X3", X.id, { situacao: "arquivado", publicadoEm: publicadoHaDias(25), comImagem: true }),
    criar("X4", X.id, { situacao: "publicado", validade: ontem, publicadoEm: publicadoHaDias(12) }),
    criar("Y1", Y.id, { situacao: "rascunho" }),
    criar("Y2", Y.id, { situacao: "publicado", publicadoEm: publicadoHaDias(4), comImagem: true }),
    criar("Z1", Z.id, { situacao: "rascunho" }),
    criar("Z3", Z.id, { situacao: "arquivado", publicadoEm: publicadoHaDias(30) }),
  ]);
  const informativos = {} as Matriz["informativos"];
  const titulos = {} as Matriz["titulos"];
  for (const [codigo, id, titulo] of criados) {
    informativos[codigo] = id;
    titulos[codigo] = titulo;
  }

  // Depois de os informativos existirem: ENT entra (a participação nova), EXP sai, REC perde o
  // acesso e Z é desativado.
  await admin.from("participacoes_ministerio").delete().eq("ministerio_id", X.id).eq("perfil_id", EXP.id);
  await admin.from("perfis").update({ situacao: "acesso_removido" }).eq("id", REC.id);
  await vincular(ENT.id, X.id, "participante");
  await admin.from("ministerios").update({ ativo: false, desativado_em: new Date().toISOString() }).eq("id", Z.id);

  return { sufixo, atores, ministerios: { X, Y, Z }, informativos, titulos };
}

/** Quem lê cada informativo (matriz §3), sem o visitante (que não lê nada). */
export const QUEM_LE: Record<CodigoDeInformativo, SiglaDoAtor[]> = {
  G1: ["ADM"],
  G2: ["ADM", "LX", "LY", "LXY", "PX", "REB", "EXP", "ENT", "NM", "PY"],
  G3: ["ADM", "LX", "LY", "LXY", "PX", "REB", "EXP", "ENT", "NM", "PY"],
  G4: ["ADM", "LX", "LY", "LXY", "PX", "REB", "EXP", "ENT", "NM", "PY"],
  X1: ["ADM", "LX", "LXY"],
  X2: ["ADM", "LX", "LXY", "PX", "REB", "ENT"],
  X3: ["ADM", "LX", "LXY", "PX", "REB", "ENT"],
  X4: ["ADM", "LX", "LXY", "PX", "REB", "ENT"],
  Y1: ["ADM", "LY", "LXY"],
  Y2: ["ADM", "LY", "LXY", "PY"],
  Z1: ["ADM"],
  Z3: ["ADM"],
};

/** Informativos que têm imagem na massa da matriz (§2). */
export const COM_IMAGEM: CodigoDeInformativo[] = ["G1", "G2", "X1", "X2", "X3", "Y2"];

/**
 * Cria `n` informativos gerais PÚBLICOS e publicados, de uma vez (para a paginação e o desempenho da página
 * pública). Títulos "<prefixo> 001", "<prefixo> 002"...; o 001 é o mais recente (publicado há 1 hora), o último o
 * mais antigo. Metade (os de número ímpar) com imagem. Devolve os ids na ordem de criação.
 */
/** Insere informativos publicados em lotes de 20: cada publicação gera avisos para todas as contas (feature 015), e um único comando com 200 estoura o limite de tempo do banco. */
export async function inserirInformativosEmLotes(linhas: Record<string, unknown>[]): Promise<{ id: string; titulo?: string; imagem_alt: string | null }[]> {
  const admin = clienteAdmin();
  const todos: { id: string; titulo?: string; imagem_alt: string | null }[] = [];
  for (let i = 0; i < linhas.length; i += 20) {
    const { data, error } = await admin.from("informativos").insert(linhas.slice(i, i + 20)).select("id, titulo, imagem_alt");
    if (error) throw error;
    todos.push(...((data ?? []) as typeof todos));
  }
  return todos;
}

export async function criarInformativosPublicosEmLote(n: number, prefixo: string, opcoes: { texto?: string } = {}): Promise<string[]> {
  const admin = clienteAdmin();
  const linhas = Array.from({ length: n }, (_, i) => ({
    titulo: `${prefixo} ${String(i + 1).padStart(3, "0")}`,
    texto: opcoes.texto ?? "Conteúdo fictício de teste.",
    situacao: "publicado",
    publico: true,
    publicado_em: new Date(Date.now() - (i + 1) * 3600_000).toISOString(),
    imagem_alt: i % 2 === 0 ? `Descrição fictícia ${i + 1}` : null,
    imagem_versao: i % 2 === 0 ? new Date().toISOString() : null,
  }));
  const data = await inserirInformativosEmLotes(linhas);
  const jpeg = JPEG_PARA_BYTEA;
  const comImagem = (data ?? []).filter((l) => l.imagem_alt).map((l) => ({ informativo_id: l.id, leitura: jpeg, miniatura: jpeg }));
  if (comImagem.length > 0) {
    const { error: erroImagens } = await admin.from("imagens_informativo").insert(comImagem);
    if (erroImagens) throw erroImagens;
  }
  return (data ?? []).sort((a, b) => (a.titulo as string).localeCompare(b.titulo as string)).map((l) => l.id as string);
}

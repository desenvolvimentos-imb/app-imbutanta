// Ajuda para os testes dos estudos (010): cria estudos (com blocos e imagens) e a matriz de permissões pelo cliente
// administrativo do Supabase LOCAL, sem passar pela interface. Só dados fictícios (ADR 0010). Reaproveita as pessoas, os
// ministérios e as datas de `informativos.ts`. Também serve aos testes de integração, por isso não importa o Playwright.
import { randomUUID } from "node:crypto";
import { clienteAdmin } from "./admin";
import { criarMinisterio, criarPessoa, haDias, jpegMinimo, vincular, type Pessoa } from "./informativos";

export { haDias, jpegMinimo };

const JPEG_PARA_BYTEA = `\\x${jpegMinimo().toString("hex")}`;

/**
 * Apaga TODOS os estudos (e, em cascata, blocos e imagens) e as imagens pendentes do banco local. Os testes de tela
 * partilham o mesmo banco e cada um monta a própria massa; sem limpar, os estudos de execuções anteriores enchem a lista
 * e escondem os do teste atual. Nunca roda em produção: só no Supabase local.
 */
export async function limparEstudos() {
  const admin = clienteAdmin();
  const nenhum = "00000000-0000-0000-0000-000000000000";
  const { error } = await admin.from("estudos").delete().neq("id", nenhum);
  if (error) throw error;
  const { error: erroPendentes } = await admin.from("imagens_pendentes_estudo").delete().neq("id", nenhum);
  if (erroPendentes) throw erroPendentes;
}

export type BlocoDireto =
  | { tipo: "texto"; texto: string }
  | { tipo: "video"; videoId?: string; videoTitulo?: string; comPrevia?: boolean }
  | { tipo: "fotos"; fotos: { descricao: string; legenda?: string }[] };

export type EstudoDireto = {
  /** Id do ministério; `null` = estudo geral (da igreja). */
  escopo: string | null;
  estado?: "rascunho" | "publicado" | "arquivado";
  titulo: string;
  resumo?: string;
  /** Instante ISO; padrão: agora (publicado/arquivado) ou nulo (rascunho). */
  publicadoEm?: string | null;
  editadoEm?: string | null;
  /** Descrição da capa; com ela, o estudo ganha uma capa (JPEG mínimo). */
  capa?: string;
  /** Padrão: um bloco de texto. */
  blocos?: BlocoDireto[];
  criadoPor?: string | null;
};

/** Cria um estudo direto no banco (como dono), com blocos, capa e fotos. Devolve o id, a capa e as imagens por bloco. */
export async function criarEstudoDireto(dados: EstudoDireto): Promise<{ id: string; capaId: string | null; imagensPorBloco: string[][] }> {
  const admin = clienteAdmin();
  const estado = dados.estado ?? "publicado";
  const publicadoEm = estado === "rascunho" ? (dados.publicadoEm ?? null) : (dados.publicadoEm ?? new Date().toISOString());
  const { data, error } = await admin
    .from("estudos")
    .insert({
      ministerio_id: dados.escopo,
      titulo: dados.titulo,
      resumo: dados.resumo ?? "Resumo fictício do estudo.",
      situacao: estado,
      publicado_em: publicadoEm,
      editado_em: dados.editadoEm ?? null,
      criado_por: dados.criadoPor ?? null,
    })
    .select("id")
    .single();
  if (error || !data) throw error ?? new Error("estudo não criado");
  const id = data.id as string;

  const blocos: BlocoDireto[] = dados.blocos ?? [{ tipo: "texto", texto: "Texto fictício de teste." }];
  const imagensPorBloco: string[][] = [];
  for (const [i, bloco] of blocos.entries()) {
    const blocoId = randomUUID();
    const { error: erroBloco } = await admin.from("blocos_estudo").insert({
      id: blocoId,
      estudo_id: id,
      posicao: i + 1,
      tipo: bloco.tipo,
      texto: bloco.tipo === "texto" ? bloco.texto : null,
      video_id: bloco.tipo === "video" ? (bloco.videoId ?? "AAAAAAAAAAA") : null,
      video_titulo: bloco.tipo === "video" ? (bloco.videoTitulo ?? "Vídeo fictício") : null,
    });
    if (erroBloco) throw erroBloco;
    const ids: string[] = [];
    if (bloco.tipo === "fotos") {
      for (const [n, foto] of bloco.fotos.entries()) {
        const { data: img, error: erroFoto } = await admin
          .from("imagens_estudo")
          .insert({
            estudo_id: id,
            bloco_id: blocoId,
            papel: "foto",
            posicao: n + 1,
            descricao: foto.descricao,
            legenda: foto.legenda ?? null,
            largura: 8,
            altura: 8,
            leitura: JPEG_PARA_BYTEA,
          })
          .select("id")
          .single();
        if (erroFoto || !img) throw erroFoto ?? new Error("foto não criada");
        ids.push(img.id as string);
      }
    }
    if (bloco.tipo === "video" && bloco.comPrevia) {
      const { data: img, error: erroPrevia } = await admin
        .from("imagens_estudo")
        .insert({
          estudo_id: id,
          bloco_id: blocoId,
          papel: "previa_video",
          descricao: bloco.videoTitulo ?? "Vídeo fictício",
          largura: 8,
          altura: 8,
          leitura: JPEG_PARA_BYTEA,
        })
        .select("id")
        .single();
      if (erroPrevia || !img) throw erroPrevia ?? new Error("pré-visualização não criada");
      ids.push(img.id as string);
    }
    imagensPorBloco.push(ids);
  }

  let capaId: string | null = null;
  if (dados.capa) {
    const { data: img, error: erroCapa } = await admin
      .from("imagens_estudo")
      .insert({
        estudo_id: id,
        papel: "capa",
        descricao: dados.capa,
        largura: 8,
        altura: 8,
        leitura: JPEG_PARA_BYTEA,
        miniatura: JPEG_PARA_BYTEA,
      })
      .select("id")
      .single();
    if (erroCapa || !img) throw erroCapa ?? new Error("capa não criada");
    capaId = img.id as string;
    const { error: erroVinculo } = await admin.from("estudos").update({ capa_id: capaId, capa_alt: dados.capa }).eq("id", id);
    if (erroVinculo) throw erroVinculo;
  }
  return { id, capaId, imagensPorBloco };
}

// ===== A matriz de permissões (contracts/matriz-permissoes.md §1 a §3), com contas de verdade =====

export const ATORES_DA_MATRIZ_ESTUDOS = ["ADM", "LX", "LY", "LXY", "PX", "REB", "EXP", "ENT", "NM", "PY", "PEN", "REC"] as const;
export type SiglaDoAtorEstudo = (typeof ATORES_DA_MATRIZ_ESTUDOS)[number];
export const CODIGOS_DE_ESTUDO = ["G1", "G2", "G3", "X1", "X2", "X3", "Y1", "Y2", "Z1", "Z3"] as const;
export type CodigoDeEstudo = (typeof CODIGOS_DE_ESTUDO)[number];

export type MatrizEstudos = {
  sufixo: string;
  atores: Record<SiglaDoAtorEstudo, Pessoa>;
  ministerios: { X: { id: string; nome: string }; Y: { id: string; nome: string }; Z: { id: string; nome: string } };
  estudos: Record<CodigoDeEstudo, string>;
  titulos: Record<CodigoDeEstudo, string>;
  /** Id da capa (quando o estudo tem) e das imagens de bloco, para testar a rota de imagem. */
  capas: Partial<Record<CodigoDeEstudo, string>>;
  imagens: Partial<Record<CodigoDeEstudo, string[]>>;
};

/**
 * Monta no banco local os 12 atores da matriz que têm conta (ANO é só o visitante sem login), os ministérios X e Y
 * (ativos) e Z (desativado) e os 10 estudos G1..G3, X1..X3, Y1, Y2, Z1, Z3 com os estados, capas e blocos da §2. As datas
 * são relativas a hoje (nada de data fixa).
 */
export async function montarMatrizEstudos(): Promise<MatrizEstudos> {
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

  const criar = async (codigo: CodigoDeEstudo, escopo: string | null, dados: Partial<EstudoDireto>) => {
    const titulo = `Estudo ${codigo} ${sufixo}`;
    const r = await criarEstudoDireto({ escopo, titulo, criadoPor: ADM.id, ...dados });
    return { codigo, titulo, ...r };
  };
  const fotos2 = [{ descricao: "Descrição da foto 1", legenda: "Legenda da foto 1" }, { descricao: "Descrição da foto 2" }];
  const criados = await Promise.all([
    criar("G1", null, { estado: "rascunho", capa: "Capa de G1" }),
    criar("G2", null, { estado: "publicado", publicadoEm: haDias(2), capa: "Capa de G2", blocos: [{ tipo: "texto", texto: "Texto de G2." }, { tipo: "fotos", fotos: fotos2 }] }),
    criar("G3", null, { estado: "arquivado", publicadoEm: haDias(20) }),
    criar("X1", X.id, { estado: "rascunho", capa: "Capa de X1" }),
    criar("X2", X.id, {
      estado: "publicado",
      publicadoEm: haDias(9),
      blocos: [{ tipo: "texto", texto: "Texto de X2." }, { tipo: "video", comPrevia: true }, { tipo: "fotos", fotos: [{ descricao: "Foto de X2" }] }],
    }),
    criar("X3", X.id, { estado: "arquivado", publicadoEm: haDias(25), capa: "Capa de X3" }),
    criar("Y1", Y.id, { estado: "rascunho" }),
    criar("Y2", Y.id, { estado: "publicado", publicadoEm: haDias(4), blocos: [{ tipo: "fotos", fotos: [{ descricao: "Foto de Y2" }] }] }),
    criar("Z1", Z.id, { estado: "rascunho" }),
    criar("Z3", Z.id, { estado: "arquivado", publicadoEm: haDias(30) }),
  ]);
  const estudos = {} as MatrizEstudos["estudos"];
  const titulos = {} as MatrizEstudos["titulos"];
  const capas: MatrizEstudos["capas"] = {};
  const imagens: MatrizEstudos["imagens"] = {};
  for (const c of criados) {
    estudos[c.codigo] = c.id;
    titulos[c.codigo] = c.titulo;
    if (c.capaId) capas[c.codigo] = c.capaId;
    const doBloco = c.imagensPorBloco.flat();
    if (doBloco.length > 0) imagens[c.codigo] = doBloco;
  }

  // Depois de os estudos existirem: ENT entra, EXP sai, REC perde o acesso e Z é desativado.
  await admin.from("participacoes_ministerio").delete().eq("ministerio_id", X.id).eq("perfil_id", EXP.id);
  await admin.from("perfis").update({ situacao: "acesso_removido" }).eq("id", REC.id);
  await vincular(ENT.id, X.id, "participante");
  await admin.from("ministerios").update({ ativo: false, desativado_em: new Date().toISOString() }).eq("id", Z.id);

  return { sufixo, atores, ministerios: { X, Y, Z }, estudos, titulos, capas, imagens };
}

/** Quem lê cada estudo (matriz §3), sem o visitante (que não lê nada). */
export const QUEM_LE_ESTUDO: Record<CodigoDeEstudo, SiglaDoAtorEstudo[]> = {
  G1: ["ADM"],
  G2: ["ADM", "LX", "LY", "LXY", "PX", "REB", "EXP", "ENT", "NM", "PY"],
  G3: ["ADM", "LX", "LY", "LXY", "PX", "REB", "EXP", "ENT", "NM", "PY"],
  X1: ["ADM", "LX", "LXY"],
  X2: ["ADM", "LX", "LXY", "PX", "REB", "ENT"],
  X3: ["ADM", "LX", "LXY", "PX", "REB", "ENT"],
  Y1: ["ADM", "LY", "LXY"],
  Y2: ["ADM", "LY", "LXY", "PY"],
  Z1: ["ADM"],
  Z3: ["ADM"],
};

/** Estudos que têm imagem (capa, foto ou pré-visualização) na massa da matriz (§2). */
export const COM_IMAGEM_ESTUDO: CodigoDeEstudo[] = ["G1", "G2", "X1", "X2", "X3", "Y2"];

/**
 * Cria `n` estudos publicados de uma vez (para a paginação). Títulos "<prefixo> 001", "<prefixo> 002"...; o 001 é o mais
 * recente (publicado há 1 hora), o último o mais antigo. Metade (os de número ímpar) com capa. Gerais, ou do ministério
 * informado. Devolve os ids na ordem dos títulos.
 */
export async function criarEstudosEmLote(n: number, prefixo: string, opcoes: { escopo?: string | null } = {}): Promise<string[]> {
  const admin = clienteAdmin();
  const linhas = Array.from({ length: n }, (_, i) => ({
    ministerio_id: opcoes.escopo ?? null,
    titulo: `${prefixo} ${String(i + 1).padStart(3, "0")}`,
    resumo: `Resumo fictício ${i + 1}.`,
    situacao: "publicado",
    publicado_em: new Date(Date.now() - (i + 1) * 3600_000).toISOString(),
  }));
  // Em lotes de 20: cada publicação gera avisos para todas as contas (feature 015) e um comando só com muitas linhas estoura o limite de tempo do banco.
  const data: { id: string; titulo: string }[] = [];
  for (let i = 0; i < linhas.length; i += 20) {
    const { data: lote, error } = await admin.from("estudos").insert(linhas.slice(i, i + 20)).select("id, titulo");
    if (error) throw error;
    data.push(...((lote ?? []) as typeof data));
  }
  const ordenados = (data ?? []).sort((a, b) => (a.titulo as string).localeCompare(b.titulo as string));
  const capas = ordenados
    .filter((_, i) => i % 2 === 0)
    .map((l, i) => ({ estudo_id: l.id, papel: "capa", descricao: `Capa fictícia ${i * 2 + 1}`, largura: 8, altura: 8, leitura: JPEG_PARA_BYTEA, miniatura: JPEG_PARA_BYTEA }));
  if (capas.length > 0) {
    const { data: criadas, error: erroCapas } = await admin.from("imagens_estudo").insert(capas).select("id, estudo_id, descricao");
    if (erroCapas) throw erroCapas;
    for (const c of criadas ?? []) {
      await admin.from("estudos").update({ capa_id: c.id, capa_alt: c.descricao }).eq("id", c.estudo_id);
    }
  }
  return ordenados.map((l) => l.id as string);
}

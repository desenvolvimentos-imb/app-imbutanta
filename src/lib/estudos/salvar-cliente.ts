// A orquestração do botão Salvar quando o estudo tem imagens NOVAS (escolhidas agora, ainda só no navegador): cada imagem
// sobe numa chamada própria (uma por vez, em ordem: capa primeiro, depois as fotos na ordem dos blocos), e só quando TODAS
// subiram o conteúdo é salvo, com os ids que o servidor deu. Assim nenhuma chamada carrega várias imagens (cabe no limite de
// corpo da requisição), e uma falha no meio não perde nada: o que já subiu fica guardado em `enviadas` e a nova tentativa
// NÃO reenvia. As ações entram por parâmetro (`acoes`), o que deixa a lógica testável sem navegador nem servidor.
import { montarPayload, montarReferencias, type EstadoEditor } from "@/lib/estudos/editor";
import type { ResultadoAcao } from "@/lib/estudos/resultado-acao";
import type { EntradaSalvarEstudo } from "@/app/(app)/estudos/gerenciar/acoes";

export const MENSAGEM_SEM_CONEXAO =
  "Sem conexão. Seu texto e seus blocos continuam aqui. Verifique a internet e toque em Salvar de novo.";

/** Uma imagem já preparada no navegador (JPEG reduzido), ainda não enviada. A capa leva também a miniatura. */
export type ImagemLocal = {
  papel: "capa" | "foto";
  leitura: Blob;
  miniatura?: Blob;
  largura: number;
  altura: number;
};

export type AcoesDoSalvar = {
  enviarImagem: (dados: ImagemLocal) => Promise<ResultadoAcao<{ id: string }>>;
  salvarEstudo: (entrada: EntradaSalvarEstudo) => Promise<ResultadoAcao<{ id: string }>>;
};

/** `enviadas`: id local → id dado pelo servidor, para a próxima tentativa não reenviar. */
export type ResultadoSalvar = ResultadoAcao<{ id: string }> & { enviadas: Record<string, string> };

/** Ids das imagens do estudo na ordem em que sobem: a capa e depois as fotos, de cima para baixo. */
function idsEmOrdem(estado: EstadoEditor): string[] {
  const ids: string[] = [];
  if (estado.capa) ids.push(estado.capa.imagemId);
  for (const bloco of estado.blocos) {
    if (bloco.tipo === "fotos") for (const foto of bloco.fotos) ids.push(foto.imagemId);
  }
  return ids;
}

/** O conteúdo para a ação de salvar, com os ids locais trocados pelos do servidor. */
function entradaDoSalvar(
  estado: EstadoEditor,
  mapa: Record<string, string>,
  escopo: string | undefined,
  id: string | undefined,
): EntradaSalvarEstudo {
  const troca = (imagemId: string) => mapa[imagemId] ?? imagemId;
  const payload = montarPayload(estado);
  return {
    id,
    escopo,
    titulo: payload.titulo,
    resumo: payload.resumo,
    capa: payload.capa ? { ...payload.capa, imagemId: troca(payload.capa.imagemId) } : null,
    blocos: payload.blocos.map((b) =>
      b.tipo === "fotos" ? { ...b, fotos: b.fotos.map((f) => ({ ...f, imagemId: troca(f.imagemId) })) } : b,
    ),
    referencias: montarReferencias(estado),
  };
}

export async function salvarComImagens(args: {
  estado: EstadoEditor;
  /** Só na criação: "geral" ou o id do ministério. */
  escopo: string | undefined;
  /** Ausente na criação. */
  id: string | undefined;
  /** Imagens novas, por id local. */
  locais: Record<string, ImagemLocal>;
  /** O que já subiu numa tentativa anterior (id local → id do servidor). */
  enviadas: Record<string, string>;
  acoes: AcoesDoSalvar;
}): Promise<ResultadoSalvar> {
  const { estado, escopo, id, locais, acoes } = args;
  let mapa = { ...args.enviadas };
  let reenviou = false;

  for (;;) {
    for (const imagemId of idsEmOrdem(estado)) {
      const local = locais[imagemId];
      if (!local || mapa[imagemId]) continue;
      let resposta: ResultadoAcao<{ id: string }>;
      try {
        resposta = await acoes.enviarImagem(local);
      } catch {
        return { ok: false, erro: MENSAGEM_SEM_CONEXAO, enviadas: mapa };
      }
      if (!resposta.ok) return { ...resposta, enviadas: mapa };
      mapa = { ...mapa, [imagemId]: resposta.id };
    }

    let resposta: ResultadoAcao<{ id: string }>;
    try {
      resposta = await acoes.salvarEstudo(entradaDoSalvar(estado, mapa, escopo, id));
    } catch {
      return { ok: false, erro: MENSAGEM_SEM_CONEXAO, enviadas: mapa };
    }
    // Uma imagem pendente expirou (ou foi limpa): reenvia as novas UMA vez e tenta de novo; se repetir, devolve o erro.
    if (!resposta.ok && resposta.codigo === "imagem_nao_encontrada" && !reenviou && Object.keys(locais).length > 0) {
      reenviou = true;
      mapa = {};
      continue;
    }
    return { ...resposta, enviadas: mapa };
  }
}

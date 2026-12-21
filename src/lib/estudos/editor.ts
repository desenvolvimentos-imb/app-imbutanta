// Lógica PURA do editor de estudos: o estado da tela (título, resumo, capa e blocos) e as ações sobre ele. Sem React e sem
// nada do navegador (por isso tem teste de unidade). O componente de cliente guarda este estado num `useReducer` e só
// desenha. A ORDEM do array de blocos é a ordem do estudo (a tela e o banco concordam), e o `id` de cada bloco é mantido
// de uma gravação para a outra (é a ele que imagens e pré-visualizações se ligam).
import { lerAnotacoes } from "@/lib/biblia/anotacoes";
import type { Anotacao } from "@/lib/biblia/validacao";

export type ImagemEditor = {
  imagemId: string;
  descricao: string;
  /** Endereço para mostrar a imagem na tela (prévia local ou rota de imagem); não vai ao banco. */
  previaUrl: string | null;
};
export type FotoEditor = ImagemEditor & { legenda: string };

export type BlocoEditor =
  /** `anotacoes`: referências bíblicas incluídas pelo seletor (030); ausente = nenhuma. Viaja à parte do conteúdo (`montarReferencias`). */
  | { id: string; tipo: "texto"; texto: string; anotacoes?: Anotacao[] }
  | {
      id: string;
      tipo: "video";
      /** O que a pessoa digitou. */
      url: string;
      videoId: string;
      titulo: string;
      previaId: string | null;
      previaUrl: string | null;
    }
  | { id: string; tipo: "fotos"; fotos: FotoEditor[] };

export type TipoDeBloco = BlocoEditor["tipo"];

export type EstadoEditor = {
  titulo: string;
  resumo: string;
  capa: ImagemEditor | null;
  blocos: BlocoEditor[];
  /** Há algo ainda não salvo? Só o que MUDOU de verdade marca. */
  alterado: boolean;
};

export type Direcao = "cima" | "baixo";
export type GeradorDeId = () => string;

const idPadrao: GeradorDeId = () => crypto.randomUUID();

export function estadoInicial(dados: {
  titulo?: string;
  resumo?: string;
  capa?: ImagemEditor | null;
  blocos?: BlocoEditor[];
}): EstadoEditor {
  return {
    titulo: dados.titulo ?? "",
    resumo: dados.resumo ?? "",
    capa: dados.capa ?? null,
    blocos: dados.blocos ?? [],
    alterado: false,
  };
}

/** Depois de salvar com sucesso: nada mais a perder. */
export const marcarSalvo = (estado: EstadoEditor): EstadoEditor => ({ ...estado, alterado: false });

const alterar = (estado: EstadoEditor, parte: Partial<EstadoEditor>): EstadoEditor => ({ ...estado, ...parte, alterado: true });

export function editarCampo(estado: EstadoEditor, campo: "titulo" | "resumo", valor: string): EstadoEditor {
  return estado[campo] === valor ? estado : alterar(estado, { [campo]: valor });
}

export function definirCapa(estado: EstadoEditor, capa: ImagemEditor | null): EstadoEditor {
  return alterar(estado, { capa });
}

/**
 * Depois de salvar: as imagens novas passam a ter o id que o servidor deu (é com ele que a próxima gravação as reconhece).
 * Não marca alteração (é só a troca de nome do que já foi salvo).
 */
export function trocarIdsDeImagens(estado: EstadoEditor, mapa: Record<string, string>): EstadoEditor {
  const novo = (id: string) => mapa[id] ?? id;
  return {
    ...estado,
    capa: estado.capa ? { ...estado.capa, imagemId: novo(estado.capa.imagemId) } : null,
    blocos: estado.blocos.map((b) =>
      b.tipo === "fotos" ? { ...b, fotos: b.fotos.map((f) => ({ ...f, imagemId: novo(f.imagemId) })) } : b,
    ),
  };
}

export function adicionarBloco(estado: EstadoEditor, tipo: TipoDeBloco, novoId: GeradorDeId = idPadrao): EstadoEditor {
  const id = novoId();
  const bloco: BlocoEditor =
    tipo === "texto"
      ? { id, tipo, texto: "" }
      : tipo === "video"
        ? { id, tipo, url: "", videoId: "", titulo: "", previaId: null, previaUrl: null }
        : { id, tipo, fotos: [] };
  return alterar(estado, { blocos: [...estado.blocos, bloco] });
}

function trocar<T>(lista: T[], i: number, direcao: Direcao): T[] | null {
  const j = direcao === "cima" ? i - 1 : i + 1;
  if (i < 0 || i >= lista.length || j < 0 || j >= lista.length) return null;
  const copia = [...lista];
  [copia[i], copia[j]] = [copia[j], copia[i]];
  return copia;
}

/** Sobe ou desce o bloco. O primeiro não sobe e o último não desce: o MESMO estado volta, sem marcar alteração. */
export function moverBloco(estado: EstadoEditor, indice: number, direcao: Direcao): EstadoEditor {
  const blocos = trocar(estado.blocos, indice, direcao);
  return blocos ? alterar(estado, { blocos }) : estado;
}

export function removerBloco(estado: EstadoEditor, id: string): EstadoEditor {
  if (!estado.blocos.some((b) => b.id === id)) return estado;
  return alterar(estado, { blocos: estado.blocos.filter((b) => b.id !== id) });
}

const mudarBloco = (estado: EstadoEditor, id: string, f: (b: BlocoEditor) => BlocoEditor): EstadoEditor => {
  let mudou = false;
  const blocos = estado.blocos.map((b) => {
    if (b.id !== id) return b;
    const novo = f(b);
    if (novo !== b) mudou = true;
    return novo;
  });
  return mudou ? alterar(estado, { blocos }) : estado;
};

export function editarTexto(estado: EstadoEditor, id: string, texto: string): EstadoEditor {
  return mudarBloco(estado, id, (b) => (b.tipo === "texto" && b.texto !== texto ? { ...b, texto } : b));
}

/** Guarda as anotações das referências bíblicas de um bloco de texto. Só marca "alterado" se mudaram de verdade. */
export function editarAnotacoes(estado: EstadoEditor, id: string, anotacoes: Anotacao[]): EstadoEditor {
  return mudarBloco(estado, id, (b) => {
    if (b.tipo !== "texto") return b;
    if (JSON.stringify(b.anotacoes ?? []) === JSON.stringify(anotacoes)) return b;
    return { ...b, anotacoes };
  });
}

/** Muda campos do bloco de vídeo (link, id, título e pré-visualização). */
export function editarVideo(
  estado: EstadoEditor,
  id: string,
  parte: Partial<Pick<Extract<BlocoEditor, { tipo: "video" }>, "url" | "videoId" | "titulo" | "previaId" | "previaUrl">>,
): EstadoEditor {
  return mudarBloco(estado, id, (b) => {
    if (b.tipo !== "video") return b;
    const mudou = (Object.keys(parte) as (keyof typeof parte)[]).some((k) => b[k] !== parte[k]);
    return mudou ? { ...b, ...parte } : b;
  });
}

const mudarFotos = (estado: EstadoEditor, id: string, f: (fotos: FotoEditor[]) => FotoEditor[] | null): EstadoEditor =>
  mudarBloco(estado, id, (b) => {
    if (b.tipo !== "fotos") return b;
    const fotos = f(b.fotos);
    return fotos ? { ...b, fotos } : b;
  });

export function adicionarFotos(estado: EstadoEditor, id: string, novas: FotoEditor[]): EstadoEditor {
  return novas.length === 0 ? estado : mudarFotos(estado, id, (fotos) => [...fotos, ...novas]);
}

export function moverFoto(estado: EstadoEditor, id: string, indice: number, direcao: Direcao): EstadoEditor {
  return mudarFotos(estado, id, (fotos) => trocar(fotos, indice, direcao));
}

export function removerFoto(estado: EstadoEditor, id: string, imagemId: string): EstadoEditor {
  return mudarFotos(estado, id, (fotos) => (fotos.some((f) => f.imagemId === imagemId) ? fotos.filter((f) => f.imagemId !== imagemId) : null));
}

export function editarFoto(
  estado: EstadoEditor,
  id: string,
  imagemId: string,
  parte: Partial<Pick<FotoEditor, "descricao" | "legenda">>,
): EstadoEditor {
  return mudarFotos(estado, id, (fotos) => {
    let mudou = false;
    const novas = fotos.map((f) => {
      if (f.imagemId !== imagemId) return f;
      const diferente = (Object.keys(parte) as (keyof typeof parte)[]).some((k) => f[k] !== parte[k]);
      if (!diferente) return f;
      mudou = true;
      return { ...f, ...parte };
    });
    return mudou ? novas : null;
  });
}

/**
 * O conteúdo como a ação de salvar o recebe (e `validarConteudoDoEstudo` valida): a ordem do array é a ordem da tela e os
 * ids dos blocos são os mesmos de antes. O que é só da tela (`url`, `previaUrl`) fica de fora.
 */
export function montarPayload(estado: EstadoEditor): {
  titulo: string;
  resumo: string;
  capa: { imagemId: string; descricao: string } | null;
  blocos: ConteudoPayloadBloco[];
} {
  return {
    titulo: estado.titulo,
    resumo: estado.resumo,
    capa: estado.capa ? { imagemId: estado.capa.imagemId, descricao: estado.capa.descricao } : null,
    blocos: estado.blocos.map((b): ConteudoPayloadBloco => {
      if (b.tipo === "texto") return { id: b.id, tipo: "texto", texto: b.texto };
      if (b.tipo === "video") {
        return { id: b.id, tipo: "video", videoId: b.videoId, titulo: b.titulo, previaId: b.previaId };
      }
      return {
        id: b.id,
        tipo: "fotos",
        fotos: b.fotos.map((f) => ({ imagemId: f.imagemId, descricao: f.descricao, legenda: f.legenda })),
      };
    }),
  };
}

/** As anotações de cada bloco de TEXTO que tem alguma, para gravar depois do conteúdo (030). Não entram em `montarPayload`. */
export function montarReferencias(estado: EstadoEditor): { blocoId: string; anotacoes: Anotacao[] }[] {
  return estado.blocos.flatMap((b) => (b.tipo === "texto" ? [{ blocoId: b.id, anotacoes: b.anotacoes ?? [] }] : []));
}

export type ConteudoPayloadBloco =
  | { id: string; tipo: "texto"; texto: string }
  | { id: string; tipo: "video"; videoId: string; titulo: string; previaId: string | null }
  | { id: string; tipo: "fotos"; fotos: { imagemId: string; descricao: string; legenda: string }[] };

// Do banco para a tela -------------------------------------------------------------------------------------------

type EstudoDoBanco = { id: string; titulo: string; resumo: string; capa_id: string | null; capa_alt: string | null };
type BlocoDoBanco =
  | { id: string; tipo: "texto"; texto: string; referencias?: unknown }
  | { id: string; tipo: "video"; videoId: string; videoTitulo: string }
  | { id: string; tipo: "fotos" };
type ImagemDoBanco = {
  id: string;
  bloco_id: string | null;
  papel: "capa" | "foto" | "previa_video";
  posicao: number;
  descricao: string | null;
  legenda: string | null;
};

/** Endereço para MOSTRAR a imagem na tela do editor (rota protegida por sessão; só a capa tem miniatura). */
export const enderecoDaImagem = (estudoId: string, imagemId: string, tamanho: "leitura" | "miniatura" = "leitura") =>
  `/estudos/${estudoId}/imagem/${imagemId}?t=${tamanho}`;

/** O estado do editor para um estudo que já existe (a edição parte do que está salvo; `alterado` começa falso). */
export function estadoDeEstudo(estudo: EstudoDoBanco, blocos: BlocoDoBanco[], imagens: ImagemDoBanco[]): EstadoEditor {
  const previaDe = (blocoId: string) => imagens.find((i) => i.papel === "previa_video" && i.bloco_id === blocoId) ?? null;
  return estadoInicial({
    titulo: estudo.titulo,
    resumo: estudo.resumo,
    capa:
      estudo.capa_id && estudo.capa_alt
        ? { imagemId: estudo.capa_id, descricao: estudo.capa_alt, previaUrl: enderecoDaImagem(estudo.id, estudo.capa_id, "miniatura") }
        : null,
    blocos: blocos.map((b): BlocoEditor => {
      if (b.tipo === "texto") {
        const anotacoes = lerAnotacoes(b.referencias);
        return anotacoes.length ? { id: b.id, tipo: "texto", texto: b.texto, anotacoes } : { id: b.id, tipo: "texto", texto: b.texto };
      }
      if (b.tipo === "video") {
        const previa = previaDe(b.id);
        return {
          id: b.id,
          tipo: "video",
          url: b.videoId ? `https://youtu.be/${b.videoId}` : "",
          videoId: b.videoId,
          titulo: b.videoTitulo,
          previaId: previa?.id ?? null,
          previaUrl: previa ? enderecoDaImagem(estudo.id, previa.id) : null,
        };
      }
      return {
        id: b.id,
        tipo: "fotos",
        fotos: imagens
          .filter((i) => i.papel === "foto" && i.bloco_id === b.id)
          .sort((x, y) => x.posicao - y.posicao)
          .map((i) => ({
            imagemId: i.id,
            descricao: i.descricao ?? "",
            legenda: i.legenda ?? "",
            previaUrl: enderecoDaImagem(estudo.id, i.id),
          })),
      };
    }),
  });
}

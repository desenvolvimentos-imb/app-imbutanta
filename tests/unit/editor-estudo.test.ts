// T038 (010): a lógica PURA do editor de estudos (sem React): adicionar, mover, remover e editar blocos e fotos, a marca de
// "alterado" e o conteúdo que vai à ação de salvar (a ordem da tela é a ordem do estudo; os ids são mantidos).
import { describe, expect, it } from "vitest";
import {
  adicionarBloco,
  adicionarFotos,
  editarCampo,
  editarFoto,
  editarTexto,
  estadoDeEstudo,
  estadoInicial,
  marcarSalvo,
  montarPayload,
  moverBloco,
  moverFoto,
  removerBloco,
  removerFoto,
  trocarIdsDeImagens,
  type EstadoEditor,
} from "@/lib/estudos/editor";

let n = 0;
const novoId = () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;
const texto = (e: EstadoEditor, i: number) => {
  const b = e.blocos[i];
  return b.tipo === "texto" ? b.texto : "(não é texto)";
};

function comTres(): EstadoEditor {
  let e = estadoInicial({ titulo: "T", resumo: "R" });
  for (const t of ["A", "B", "C"]) {
    e = adicionarBloco(e, "texto", novoId);
    e = editarTexto(e, e.blocos[e.blocos.length - 1].id, t);
  }
  return marcarSalvo(e);
}

describe("estado inicial e marca de alterado", () => {
  it("começa sem alteração e sem blocos", () => {
    const e = estadoInicial({ titulo: "T", resumo: "R" });
    expect(e.alterado).toBe(false);
    expect(e.blocos).toEqual([]);
    expect(e.capa).toBeNull();
  });

  it("qualquer mudança marca como alterado, e marcarSalvo limpa", () => {
    let e = estadoInicial({ titulo: "T", resumo: "R" });
    e = editarCampo(e, "titulo", "Outro");
    expect(e.alterado).toBe(true);
    expect(marcarSalvo(e).alterado).toBe(false);
  });

  it("escrever o mesmo valor que já estava NÃO marca como alterado", () => {
    const e = estadoInicial({ titulo: "T", resumo: "R" });
    expect(editarCampo(e, "titulo", "T").alterado).toBe(false);
    const c = comTres();
    expect(editarTexto(c, c.blocos[0].id, "A").alterado).toBe(false);
  });
});

describe("adicionar", () => {
  it("texto, vídeo e fotos entram no fim, cada um com identificador novo e vazio", () => {
    let e = estadoInicial({ titulo: "T", resumo: "R" });
    e = adicionarBloco(e, "texto", novoId);
    e = adicionarBloco(e, "video", novoId);
    e = adicionarBloco(e, "fotos", novoId);
    expect(e.blocos.map((b) => b.tipo)).toEqual(["texto", "video", "fotos"]);
    expect(new Set(e.blocos.map((b) => b.id)).size).toBe(3);
    expect(e.alterado).toBe(true);
    const [t, v, f] = e.blocos;
    expect(t).toMatchObject({ texto: "" });
    expect(v).toMatchObject({ url: "", videoId: "", titulo: "", previaId: null });
    expect(f).toMatchObject({ fotos: [] });
  });
});

describe("mover", () => {
  it("sobe e desce trocando o bloco com o vizinho", () => {
    const e = comTres();
    const subiu = moverBloco(e, 1, "cima");
    expect([0, 1, 2].map((i) => texto(subiu, i))).toEqual(["B", "A", "C"]);
    const desceu = moverBloco(e, 1, "baixo");
    expect([0, 1, 2].map((i) => texto(desceu, i))).toEqual(["A", "C", "B"]);
    expect(subiu.alterado).toBe(true);
  });

  it("o primeiro não sobe e o último não desce: o estado volta igual, sem marcar alteração", () => {
    const e = comTres();
    expect(moverBloco(e, 0, "cima")).toBe(e);
    expect(moverBloco(e, 2, "baixo")).toBe(e);
    expect(moverBloco(e, 0, "cima").alterado).toBe(false);
  });

  it("índice que não existe não faz nada", () => {
    const e = comTres();
    expect(moverBloco(e, 9, "cima")).toBe(e);
    expect(moverBloco(e, -1, "baixo")).toBe(e);
  });

  it("os ids acompanham os blocos", () => {
    const e = comTres();
    const ids = e.blocos.map((b) => b.id);
    expect(moverBloco(e, 2, "cima").blocos.map((b) => b.id)).toEqual([ids[0], ids[2], ids[1]]);
  });
});

describe("remover", () => {
  it("tira o bloco certo e mantém a ordem dos outros", () => {
    const e = comTres();
    const r = removerBloco(e, e.blocos[1].id);
    expect([0, 1].map((i) => texto(r, i))).toEqual(["A", "C"]);
    expect(r.alterado).toBe(true);
  });
  it("id que não existe não faz nada", () => {
    const e = comTres();
    expect(removerBloco(e, "inexistente")).toBe(e);
  });
});

describe("fotos", () => {
  function comFotos(): EstadoEditor {
    let e = adicionarBloco(estadoInicial({ titulo: "T", resumo: "R" }), "fotos", novoId);
    const id = e.blocos[0].id;
    e = { ...e, blocos: [{ id, tipo: "fotos", fotos: ["a", "b", "c"].map((x) => ({ imagemId: `img-${x}`, descricao: `Foto ${x}`, legenda: "", previaUrl: null })) }] };
    return marcarSalvo(e);
  }
  const ordem = (e: EstadoEditor) => (e.blocos[0].tipo === "fotos" ? e.blocos[0].fotos.map((f) => f.imagemId) : []);

  it("moverFoto troca com a vizinha e não passa das pontas", () => {
    const e = comFotos();
    const id = e.blocos[0].id;
    expect(ordem(moverFoto(e, id, 1, "cima"))).toEqual(["img-b", "img-a", "img-c"]);
    expect(ordem(moverFoto(e, id, 1, "baixo"))).toEqual(["img-a", "img-c", "img-b"]);
    expect(moverFoto(e, id, 0, "cima")).toBe(e);
    expect(moverFoto(e, id, 2, "baixo")).toBe(e);
  });

  it("removerFoto tira só aquela foto", () => {
    const e = comFotos();
    const r = removerFoto(e, e.blocos[0].id, "img-b");
    expect(ordem(r)).toEqual(["img-a", "img-c"]);
    expect(r.alterado).toBe(true);
  });

  it("editarFoto muda descrição e legenda daquela foto; o mesmo valor não marca alteração", () => {
    const e = comFotos();
    const id = e.blocos[0].id;
    const r = editarFoto(e, id, "img-a", { descricao: "Nova descrição" });
    expect(r.blocos[0].tipo === "fotos" && r.blocos[0].fotos[0].descricao).toBe("Nova descrição");
    expect(r.alterado).toBe(true);
    expect(editarFoto(e, id, "img-a", { descricao: "Foto a" }).alterado).toBe(false);
  });
});

describe("montarPayload", () => {
  it("a ordem do array é a ordem da tela e os ids são mantidos", () => {
    const e = moverBloco(comTres(), 2, "cima");
    const p = montarPayload({ ...e, titulo: "Título", resumo: "Resumo" });
    expect(p.blocos.map((b) => b.id)).toEqual(e.blocos.map((b) => b.id));
    expect(p.blocos.map((b) => (b.tipo === "texto" ? b.texto : ""))).toEqual(["A", "C", "B"]);
    expect(p.titulo).toBe("Título");
    expect(p.capa).toBeNull();
  });

  it("vídeo, fotos e capa saem no formato que a ação valida (o título de foto e a legenda vazia viram nulo no banco, não aqui)", () => {
    let e = estadoInicial({ titulo: "T", resumo: "R" });
    e = adicionarBloco(e, "video", novoId);
    e = adicionarBloco(e, "fotos", novoId);
    const [v, f] = e.blocos;
    e = {
      ...e,
      capa: { imagemId: "cap", descricao: "Descrição da capa", previaUrl: null },
      blocos: [
        { ...(v as Extract<typeof v, { tipo: "video" }>), videoId: "dQw4w9WgXcQ", titulo: "Vídeo", previaId: "pre", url: "x", previaUrl: null },
        { ...(f as Extract<typeof f, { tipo: "fotos" }>), fotos: [{ imagemId: "i1", descricao: "D", legenda: "L", previaUrl: null }] },
      ],
    };
    const p = montarPayload(e);
    expect(p.capa).toEqual({ imagemId: "cap", descricao: "Descrição da capa" });
    expect(p.blocos[0]).toEqual({ id: v.id, tipo: "video", videoId: "dQw4w9WgXcQ", titulo: "Vídeo", previaId: "pre" });
    expect(p.blocos[1]).toEqual({ id: f.id, tipo: "fotos", fotos: [{ imagemId: "i1", descricao: "D", legenda: "L" }] });
  });
});

describe("estadoDeEstudo (do banco para a tela)", () => {
  it("monta capa, blocos na ordem, prévia do vídeo e fotos da ordem certa, sem marcar alteração", () => {
    const e = estadoDeEstudo(
      { id: "est", titulo: "T", resumo: "R", capa_id: "cap", capa_alt: "Capa alt" },
      [
        { id: "b1", tipo: "texto", texto: "Olá" },
        { id: "b2", tipo: "video", videoId: "dQw4w9WgXcQ", videoTitulo: "Vídeo" },
        { id: "b3", tipo: "fotos" },
      ],
      [
        { id: "f2", bloco_id: "b3", papel: "foto", posicao: 2, descricao: "Segunda", legenda: null },
        { id: "f1", bloco_id: "b3", papel: "foto", posicao: 1, descricao: "Primeira", legenda: "L" },
        { id: "pv", bloco_id: "b2", papel: "previa_video", posicao: 1, descricao: null, legenda: null },
      ],
    );
    expect(e.alterado).toBe(false);
    expect(e.capa).toMatchObject({ imagemId: "cap", descricao: "Capa alt" });
    expect(e.blocos.map((b) => b.tipo)).toEqual(["texto", "video", "fotos"]);
    expect(e.blocos[1]).toMatchObject({ videoId: "dQw4w9WgXcQ", titulo: "Vídeo", previaId: "pv" });
    const fotos = e.blocos[2].tipo === "fotos" ? e.blocos[2].fotos : [];
    expect(fotos.map((f) => f.imagemId)).toEqual(["f1", "f2"]);
    expect(fotos[1].legenda).toBe("");
    // salvar sem mexer devolve o mesmo conteúdo (nada se perde ao editar um estudo com blocos que a tela ainda não edita)
    const p = montarPayload(e);
    expect(p.blocos[1]).toEqual({ id: "b2", tipo: "video", videoId: "dQw4w9WgXcQ", titulo: "Vídeo", previaId: "pv" });
  });
});

describe("trocarIdsDeImagens (depois de salvar as imagens novas)", () => {
  it("troca os ids locais da capa e das fotos pelos do servidor, sem marcar alteração", () => {
    let e = estadoInicial({ titulo: "T", resumo: "R", capa: { imagemId: "local-capa", descricao: "Capa", previaUrl: null } });
    e = adicionarBloco(e, "fotos", () => "00000000-0000-4000-8000-0000000000f1");
    e = adicionarFotos(e, "00000000-0000-4000-8000-0000000000f1", [
      { imagemId: "local-1", descricao: "Um", legenda: "", previaUrl: null },
      { imagemId: "ja-gravada", descricao: "Dois", legenda: "", previaUrl: null },
    ]);
    e = marcarSalvo(e);
    const novo = trocarIdsDeImagens(e, { "local-capa": "srv-capa", "local-1": "srv-1" });
    expect(novo.capa?.imagemId).toBe("srv-capa");
    const fotos = novo.blocos[0].tipo === "fotos" ? novo.blocos[0].fotos.map((f) => f.imagemId) : [];
    expect(fotos).toEqual(["srv-1", "ja-gravada"]);
    expect(novo.alterado).toBe(false);
  });
});

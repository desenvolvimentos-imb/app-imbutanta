// Feature 016: lógica pura das imagens no editor do quiz (contagem, limite, troca/remoção, descrição, ids do servidor).
import { describe, expect, it } from "vitest";
import {
  contarImagens,
  definirImagemAlternativa,
  definirImagemPergunta,
  deServidor,
  imagensDoQuiz,
  mudarDescricaoImagem,
  novoQuiz,
  paraSalvar,
  podeAdicionarImagem,
  primeiraImagemSemDescricao,
  trocarIdsDasImagens,
  validarParaPublicar,
  type EditorQuiz,
  type ImagemEditor,
} from "@/lib/quiz/editor";
import { MAX_IMAGENS_QUIZ } from "@/lib/quiz/limites";

const img = (id: string, descricao = "Mapa fictício"): ImagemEditor => ({ id, descricao, largura: 800, altura: 600 });
const base = (): EditorQuiz => {
  const q = novoQuiz();
  return [{ ...q[0], enunciado: "Qual é o mapa?", alternativas: q[0].alternativas.map((a, i) => ({ ...a, texto: `Alt ${i + 1}` })), corretaId: q[0].alternativas[0].id }];
};

describe("imagens no editor", () => {
  it("quiz sem imagem mantém o formato antigo (sem a chave imagem)", () => {
    const q = base();
    expect("imagem" in q[0]).toBe(false);
    expect(JSON.stringify(paraSalvar(q))).not.toContain("imagem");
    expect(contarImagens(q)).toBe(0);
  });

  it("coloca, troca e remove a imagem da pergunta e da alternativa", () => {
    let q = base();
    const alt = q[0].alternativas[1].id;
    q = definirImagemPergunta(q, q[0].id, img("i1"));
    q = definirImagemAlternativa(q, q[0].id, alt, img("i2"));
    expect(imagensDoQuiz(q).map((i) => i.id)).toEqual(["i1", "i2"]);
    q = definirImagemPergunta(q, q[0].id, img("i3"));
    expect(imagensDoQuiz(q).map((i) => i.id)).toEqual(["i3", "i2"]);
    q = definirImagemPergunta(q, q[0].id, null);
    q = definirImagemAlternativa(q, q[0].id, alt, null);
    expect(contarImagens(q)).toBe(0);
    expect("imagem" in q[0]).toBe(false);
  });

  it("respeita o limite de imagens: acrescentar além dele não faz nada, trocar faz", () => {
    let q = base();
    q = [{ ...q[0], alternativas: Array.from({ length: 6 }, (_, i) => ({ id: `a${i}`, texto: `t${i}` })) }];
    for (let n = 0; n < MAX_IMAGENS_QUIZ; n++) {
      // espalha em perguntas novas para passar de 6 alternativas
      if (n % 6 === 0 && n > 0) q = [...q, { ...q[0], id: `p${n}`, alternativas: q[0].alternativas.map((a) => ({ id: `${a.id}-${n}`, texto: a.texto })), corretaId: null }];
    }
    let total = 0;
    for (const p of q) for (const a of p.alternativas) {
      if (total >= MAX_IMAGENS_QUIZ) break;
      q = definirImagemAlternativa(q, p.id, a.id, img(`x${total}`));
      total++;
    }
    expect(contarImagens(q)).toBe(MAX_IMAGENS_QUIZ);
    expect(podeAdicionarImagem(q)).toBe(false);
    const antes = q;
    expect(definirImagemPergunta(q, q[0].id, img("extra"))).toBe(antes);
    const trocada = definirImagemAlternativa(q, q[0].id, q[0].alternativas[0].id, img("nova"));
    expect(contarImagens(trocada)).toBe(MAX_IMAGENS_QUIZ);
  });

  it("muda só a descrição", () => {
    const b = base();
    let q = definirImagemPergunta(b, b[0].id, img("i1"));
    q = mudarDescricaoImagem(q, q[0].id, null, "Nova descrição");
    expect(q[0].imagem).toEqual({ ...img("i1"), descricao: "Nova descrição" });
  });

  it("descrição vazia ou só com espaços impede salvar e indica pergunta e campo", () => {
    let q = base();
    q = definirImagemPergunta(q, q[0].id, img("i1", "   "));
    expect(primeiraImagemSemDescricao(q)).toMatchObject({ pergunta: 1, campo: "imagem" });
    q = definirImagemPergunta(q, q[0].id, img("i1"));
    q = definirImagemAlternativa(q, q[0].id, q[0].alternativas[1].id, img("i2", ""));
    expect(primeiraImagemSemDescricao(q)).toMatchObject({ pergunta: 1, campo: "imagem:2" });
    expect(validarParaPublicar(q)).toMatchObject({ pergunta: 1, campo: "imagem:2" });
  });

  it("troca os ids locais pelos do servidor e vai/volta pelo formato do servidor", () => {
    let q = base();
    q = definirImagemPergunta(q, q[0].id, img("local-1"));
    q = definirImagemAlternativa(q, q[0].id, q[0].alternativas[0].id, img("local-2"));
    const t = trocarIdsDasImagens(q, { "local-1": "srv-1" });
    expect(imagensDoQuiz(t).map((i) => i.id)).toEqual(["srv-1", "local-2"]);
    const salvo = paraSalvar(t);
    expect(salvo[0].imagem).toEqual({ id: "srv-1", descricao: "Mapa fictício" });
    const volta = deServidor([{ ...salvo[0], imagem: img("srv-1"), alternativas: salvo[0].alternativas.map((a) => ({ ...a, imagem: a.imagem ? img(a.imagem.id) : null })) }]);
    expect(volta[0].imagem?.id).toBe("srv-1");
  });
});

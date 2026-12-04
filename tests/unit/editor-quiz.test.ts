// T036: lógica pura do editor do quiz (sem React). Os casos de `validarParaPublicar` são os MESMOS do teste do banco 110
// (Q2, risco R3): o editor e `publicar_quiz` têm de concordar sobre o primeiro problema e o campo.
import { describe, expect, it } from "vitest";
import {
  adicionarAlternativa,
  adicionarPergunta,
  deServidor,
  marcarCorreta,
  moverAlternativa,
  moverPergunta,
  novoQuiz,
  paraSalvar,
  podeAdicionarAlternativa,
  podeAdicionarPergunta,
  proximoEstado,
  removerAlternativa,
  removerPergunta,
  temAlteracoes,
  validarParaPublicar,
  type EditorQuiz,
} from "@/lib/quiz/editor";

const alts = (...textos: string[]) => textos.map((t, i) => ({ id: `a${i + 1}-${t}`, texto: t }));
const p = (id: string, enunciado: string, textos: string[], corretaPos: number | null = null, explicacao = "") => {
  const alternativas = alts(...textos).map((a) => ({ ...a, id: `${id}-${a.id}` }));
  return { id, enunciado, explicacao, alternativas, corretaId: corretaPos ? alternativas[corretaPos - 1].id : null };
};

describe("novoQuiz", () => {
  it("nasce com UMA pergunta de DUAS alternativas, sem correta", () => {
    const q = novoQuiz();
    expect(q).toHaveLength(1);
    expect(q[0].alternativas).toHaveLength(2);
    expect(q[0].corretaId).toBeNull();
    expect(q[0].enunciado).toBe("");
  });
  it("gera ids únicos", () => {
    const q = adicionarPergunta(novoQuiz());
    const ids = q.flatMap((x) => [x.id, ...x.alternativas.map((a) => a.id)]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("perguntas", () => {
  const base: EditorQuiz = [p("p1", "Um?", ["a", "b"], 1), p("p2", "Dois?", ["c", "d"], 2), p("p3", "Três?", ["e", "f"], 1)];
  it("adicionar põe no fim e respeita o limite de 20", () => {
    expect(adicionarPergunta(base)).toHaveLength(4);
    const vinte = Array.from({ length: 20 }, (_, i) => p(`q${i}`, "x", ["a", "b"], 1));
    expect(podeAdicionarPergunta(vinte)).toBe(false);
    expect(adicionarPergunta(vinte)).toHaveLength(20);
    expect(podeAdicionarPergunta(base)).toBe(true);
  });
  it("remover tira só a pedida", () => {
    expect(removerPergunta(base, "p2").map((x) => x.id)).toEqual(["p1", "p3"]);
  });
  it("mover sobe e desce; o primeiro não sobe e o último não desce", () => {
    expect(moverPergunta(base, "p2", "subir").map((x) => x.id)).toEqual(["p2", "p1", "p3"]);
    expect(moverPergunta(base, "p2", "descer").map((x) => x.id)).toEqual(["p1", "p3", "p2"]);
    expect(moverPergunta(base, "p1", "subir").map((x) => x.id)).toEqual(["p1", "p2", "p3"]);
    expect(moverPergunta(base, "p3", "descer").map((x) => x.id)).toEqual(["p1", "p2", "p3"]);
  });
  it("não muda o original", () => {
    const antes = JSON.stringify(base);
    moverPergunta(base, "p2", "subir");
    removerPergunta(base, "p1");
    expect(JSON.stringify(base)).toBe(antes);
  });
});

describe("alternativas", () => {
  const base: EditorQuiz = [p("p1", "Um?", ["a", "b", "c"], 2)];
  it("adicionar respeita o limite de 5", () => {
    const cinco: EditorQuiz = [p("p1", "Um?", ["a", "b", "c", "d", "e"], 1)];
    expect(podeAdicionarAlternativa(cinco[0])).toBe(false);
    expect(adicionarAlternativa(cinco, "p1")[0].alternativas).toHaveLength(5);
    expect(adicionarAlternativa(base, "p1")[0].alternativas).toHaveLength(4);
  });
  it("marcar a correta troca a marca (só uma por pergunta)", () => {
    const q = marcarCorreta(base, "p1", base[0].alternativas[2].id);
    expect(q[0].corretaId).toBe(base[0].alternativas[2].id);
  });
  it("mover mantém a marca de correta com a alternativa", () => {
    const certa = base[0].alternativas[1].id;
    const q = moverAlternativa(base, "p1", certa, "subir");
    expect(q[0].alternativas[0].id).toBe(certa);
    expect(q[0].corretaId).toBe(certa);
  });
  it("remover a correta zera a marca; remover outra mantém", () => {
    const certa = base[0].alternativas[1].id;
    expect(removerAlternativa(base, "p1", certa)[0].corretaId).toBeNull();
    expect(removerAlternativa(base, "p1", base[0].alternativas[0].id)[0].corretaId).toBe(certa);
  });
  it("não deixa menos de duas alternativas", () => {
    const duas: EditorQuiz = [p("p1", "Um?", ["a", "b"], 1)];
    expect(removerAlternativa(duas, "p1", duas[0].alternativas[0].id)[0].alternativas).toHaveLength(2);
  });
});

describe("validarParaPublicar (mesmos casos do teste 110)", () => {
  const campo = (q: EditorQuiz) => {
    const r = validarParaPublicar(q);
    return r ? `${r.pergunta}:${r.campo}` : null;
  };
  it("sem nenhuma pergunta", () => {
    expect(campo([])).toBe("0:quiz");
    expect(validarParaPublicar([])?.mensagem).toBe("Adicione ao menos uma pergunta.");
  });
  it("enunciado vazio ou só com espaços", () => {
    expect(campo([p("p1", "", ["a", "b"], 1)])).toBe("1:enunciado");
    expect(campo([p("p1", "    ", ["a", "b"], 1)])).toBe("1:enunciado");
    expect(validarParaPublicar([p("p1", "", ["a", "b"], 1)])?.mensagem).toBe("Pergunta 1: falta o enunciado.");
  });
  it("alternativa vazia ou só com espaços (a segunda)", () => {
    expect(campo([p("p1", "P", ["a", ""], 1)])).toBe("1:alternativa:2");
    expect(campo([p("p1", "P", ["a", "   "], 1)])).toBe("1:alternativa:2");
  });
  it("menos de duas alternativas", () => {
    expect(campo([p("p1", "P", ["única"], 1)])).toBe("1:alternativas");
  });
  it("alternativas iguais, sem diferenciar maiúsculas, acento e espaços das pontas", () => {
    expect(campo([p("p1", "P", ["Sim", "Talvez", "  SÍM  "], 1)])).toBe("1:repetida:3");
  });
  it("nenhuma correta marcada", () => {
    expect(campo([p("p1", "P", ["a", "b"], null)])).toBe("1:correta");
    expect(validarParaPublicar([p("p1", "P", ["a", "b"], null)])?.mensagem).toBe("Pergunta 1: marque a alternativa correta.");
  });
  it("devolve o PRIMEIRO problema, na ordem das perguntas e dos campos", () => {
    expect(campo([p("p1", "Boa", ["a", "b"], 1), p("p2", "", ["a"], null)])).toBe("2:enunciado");
  });
  it("quiz completo não tem problema", () => {
    expect(validarParaPublicar([p("p1", "Boa um", ["a", "b"], 1), p("p2", "Boa dois", ["c", "d", "e"], 3)])).toBeNull();
  });
});

describe("estado e alterações", () => {
  it("publicado é somente leitura; rascunho edita", () => {
    expect(proximoEstado("publicado", "editar")).toBe("somente-leitura");
    expect(proximoEstado("rascunho", "editar")).toBe("editavel");
    expect(proximoEstado(null, "editar")).toBe("editavel");
  });
  it("temAlteracoes compara o conteúdo, não a identidade", () => {
    const a: EditorQuiz = [p("p1", "Um?", ["a", "b"], 1)];
    const b: EditorQuiz = JSON.parse(JSON.stringify(a));
    expect(temAlteracoes(a, b)).toBe(false);
    b[0].enunciado = "Outro?";
    expect(temAlteracoes(a, b)).toBe(true);
    expect(temAlteracoes(a, moverAlternativa(a, "p1", a[0].alternativas[1].id, "subir"))).toBe(true);
  });
});

describe("conversão para o banco e do banco", () => {
  it("paraSalvar usa correta_id e explicação nula quando vazia", () => {
    const j = paraSalvar([p("p1", "Um?", ["a", "b"], 2, "  ")]);
    expect(j[0]).toMatchObject({ id: "p1", enunciado: "Um?", explicacao: null, correta_id: "p1-a2-b" });
    expect(j[0].alternativas).toHaveLength(2);
  });
  it("deServidor devolve o formato do editor", () => {
    const q = deServidor([{ id: "p1", enunciado: "Um?", explicacao: null, correta_id: "x", alternativas: [{ id: "x", texto: "a" }, { id: "y", texto: "b" }] }]);
    expect(q[0]).toEqual({ id: "p1", enunciado: "Um?", explicacao: "", corretaId: "x", alternativas: [{ id: "x", texto: "a" }, { id: "y", texto: "b" }] });
  });
});

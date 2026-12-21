import { expect, test } from "vitest";
import { validarOrdem, type MomentoEmEdicao } from "@/lib/folha-culto/validacao";

const momento = { titulo: "Leitura", duracao_minutos: null, observacao: "", responsavel_texto: null, responsavel_perfil_id: null };

test("aceita rascunho vazio e os limites inclusivos, contando caracteres como o banco", () => {
  expect(validarOrdem([], [], [])).toBeNull();
  expect(validarOrdem(Array.from({ length: 40 }, () => ({
    ...momento, titulo: "🎵".repeat(80), duracao_minutos: 600,
    observacao: "a".repeat(600), responsavel_texto: "a".repeat(100),
  })), [], [])).toBeNull();
  expect(validarOrdem([{ ...momento, duracao_minutos: 1 }], [], [])).toBeNull();
});

test.each<Partial<MomentoEmEdicao>>([
  { titulo: "  " }, { titulo: "a".repeat(81) }, { duracao_minutos: 0 }, { duracao_minutos: 601 },
  { duracao_minutos: 1.5 }, { duracao_minutos: NaN }, { observacao: "a".repeat(601) },
  { responsavel_texto: "a".repeat(101) }, { responsavel_texto: "Nome", responsavel_perfil_id: "pessoa" },
])("recusa campos inválidos (%j)", (campos) => {
  expect(validarOrdem([{ ...momento, ...campos }], ["pessoa"], [])).toBe("momento_invalido");
});

test("recusa mais de 40 momentos", () => {
  expect(validarOrdem(Array.from({ length: 41 }, () => momento), [], [])).toBe("limite_momentos");
});

test("conserva o vínculo apenas no mesmo momento já gravado", () => {
  const anterior = { ...momento, id: "momento", responsavel_perfil_id: "pessoa" };
  expect(validarOrdem([{ ...anterior, titulo: "Novo título" }], [], [anterior])).toBeNull();
  expect(validarOrdem([{ ...anterior, id: "outro" }], [], [anterior])).toBe("responsavel_invalido");
  expect(validarOrdem([{ ...anterior, id: undefined }], [], [anterior])).toBe("responsavel_invalido");
  expect(validarOrdem([{ ...anterior, id: undefined }], ["pessoa"], [anterior])).toBeNull();
});

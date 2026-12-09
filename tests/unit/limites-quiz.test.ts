// T009: os limites do quiz existem em DOIS lugares, `src/lib/quiz/limites.ts` (mensagens e validação na tela) e as
// restrições da migração (a garantia). Este teste lê o texto da migração e confere que os números batem: se alguém
// mudar um lado só, o teste falha (risco R3 do plano). O banco em si é provado no pgTAP 106.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  MAX_ALTERNATIVA,
  MAX_ALTERNATIVAS,
  MAX_ENUNCIADO,
  MAX_BYTES_IMAGEM_QUIZ,
  MAX_BYTES_MINIATURA_QUIZ,
  MAX_DESCRICAO_IMAGEM,
  MAX_EXPLICACAO,
  MAX_IMAGENS_QUIZ,
  MAX_PERGUNTAS,
  MIN_ALTERNATIVAS,
  MIN_PESSOAS_RESUMO,
} from "@/lib/quiz/limites";

const tabelas = readFileSync("supabase/migrations/20261205120001_quiz_tabelas.sql", "utf8");

describe("limites do quiz", () => {
  it("têm os valores da especificação", () => {
    expect(MAX_PERGUNTAS).toBe(20);
    expect(MIN_ALTERNATIVAS).toBe(2);
    expect(MAX_ALTERNATIVAS).toBe(5);
    expect(MAX_ENUNCIADO).toBe(300);
    expect(MAX_ALTERNATIVA).toBe(150);
    expect(MAX_EXPLICACAO).toBe(500);
    expect(MIN_PESSOAS_RESUMO).toBe(3);
  });

  it("batem com as restrições das tabelas", () => {
    expect(tabelas).toContain(`posicao between 1 and ${MAX_PERGUNTAS}`);
    expect(tabelas).toContain(`posicao between 1 and ${MAX_ALTERNATIVAS}`);
    expect(tabelas).toContain(`char_length(enunciado) <= ${MAX_ENUNCIADO}`);
    expect(tabelas).toContain(`char_length(texto) <= ${MAX_ALTERNATIVA}`);
    expect(tabelas).toContain(`char_length(explicacao) <= ${MAX_EXPLICACAO}`);
    expect(tabelas).toContain(`total between 1 and ${MAX_PERGUNTAS}`);
  });

  it("os limites das imagens batem com as restrições da migração 016", () => {
    const img = readFileSync("supabase/migrations/20261210120001_quiz_imagens_tabelas.sql", "utf8");
    expect(img).toContain(`octet_length(leitura) <= ${MAX_BYTES_IMAGEM_QUIZ}`);
    expect(img).toContain(`octet_length(miniatura) <= ${MAX_BYTES_MINIATURA_QUIZ}`);
    expect(img).toContain(`between 1 and ${MAX_DESCRICAO_IMAGEM}`);
    expect(readFileSync("supabase/migrations/20261210120002_quiz_imagens_escrita.sql", "utf8")).toContain(String(MAX_IMAGENS_QUIZ));
  });
});

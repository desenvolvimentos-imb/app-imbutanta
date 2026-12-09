// T002 (feature 019): os limites das trilhas existem em DOIS lugares, `src/lib/trilhas/limites.ts` (a tela mostra o número) e o banco (a garantia). Este teste
// lê o texto das migrações e confere que os números batem: se alguém mudar um lado só, o teste falha. O banco em si é provado nos pgTAP 154 a 156.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LIMIAR_TOTAIS, MAX_DESCRICAO, MAX_NOME, MAX_OBSERVACAO, MAX_PASSOS, MAX_TRILHAS_POR_ESCOPO } from "@/lib/trilhas/limites";

const tabelas = readFileSync("supabase/migrations/20261212120001_trilhas_tabelas.sql", "utf8");
const conclusoes = readFileSync("supabase/migrations/20261211120004_conclusoes_totais.sql", "utf8");

describe("limites das trilhas", () => {
  it("têm os valores da especificação", () => {
    expect(MAX_PASSOS).toBe(30);
    expect(MAX_TRILHAS_POR_ESCOPO).toBe(20);
    expect(LIMIAR_TOTAIS).toBe(5);
  });

  it("batem com as restrições do banco", () => {
    expect(tabelas).toContain(`limite_passos_trilha() returns integer language sql immutable as $$ select ${MAX_PASSOS} $$`);
    expect(tabelas).toContain(`limite_trilhas_por_escopo() returns integer language sql immutable as $$ select ${MAX_TRILHAS_POR_ESCOPO} $$`);
    expect(tabelas).toContain(`char_length(btrim(nome)) between 1 and ${MAX_NOME}`);
    expect(tabelas).toContain(`char_length(descricao) <= ${MAX_DESCRICAO}`);
    expect(tabelas).toContain(`char_length(observacao) <= ${MAX_OBSERVACAO}`);
    expect(tabelas).toContain(`posicao between 1 and ${MAX_PASSOS}`);
  });

  it("o limiar dos totais é o mesmo da 017", () => {
    expect(conclusoes).toContain(`select ${LIMIAR_TOTAIS} $$`);
  });
});

// Feature 024: os limites existem na tela (src/lib/agenda/limites.ts) e no banco (restrições e funções). Este teste lê as migrações e confere que batem.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MAX_DESCRICAO, MAX_LINK, MAX_LOCAL, MAX_OCORRENCIAS, MAX_TITULO } from "@/lib/agenda/limites";

describe("limites da agenda", () => {
  it("têm os valores da especificação", () => {
    expect([MAX_TITULO, MAX_LOCAL, MAX_DESCRICAO, MAX_OCORRENCIAS]).toEqual([80, 120, 2000, 60]);
    expect(MAX_LINK).toBe(300);
  });
  it("são iguais aos do banco", () => {
    const sql = readFileSync("supabase/migrations/20261214120002_agenda_tabelas.sql", "utf8");
    expect(sql).toMatch(new RegExp(`char_length\\(btrim\\(titulo\\)\\) between 1 and ${MAX_TITULO}`));
    expect(sql).toMatch(new RegExp(`char_length\\(btrim\\(local\\)\\) between 1 and ${MAX_LOCAL}`));
    expect(sql).toMatch(new RegExp(`char_length\\(descricao\\) <= ${MAX_DESCRICAO}`));
    expect(sql).toMatch(new RegExp(`char_length\\(link\\) <= ${MAX_LINK}`));
    const escrita = readFileSync("supabase/migrations/20261214120004_agenda_escrita.sql", "utf8");
    expect(escrita).toMatch(new RegExp(`limite_ocorrencias.*|${MAX_OCORRENCIAS}`));
    expect(escrita).toContain(String(MAX_OCORRENCIAS));
  });
});

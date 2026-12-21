import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { LIMITES_DA_ORDEM as limites } from "@/lib/folha-culto/limites";

test("os limites da folha acompanham as restrições do banco", () => {
  const tabelas = readFileSync("supabase/migrations/20261220120001_folha_tabelas.sql", "utf8");
  const escrita = readFileSync("supabase/migrations/20261220120004_folha_escrita.sql", "utf8");
  expect(tabelas).toContain(`char_length(btrim(titulo)) between 1 and ${limites.titulo}`);
  expect(tabelas).toContain(`duracao_minutos between ${limites.duracaoMinima} and ${limites.duracaoMaxima}`);
  expect(tabelas).toContain(`char_length(btrim(responsavel_texto)) between 1 and ${limites.responsavel}`);
  expect(tabelas).toContain(`char_length(observacao) <= ${limites.observacao}`);
  expect(escrita).toContain(`jsonb_array_length(p_momentos) > ${limites.momentos}`);
});

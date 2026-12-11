// Feature 014, T044: a forma do registro de dados pessoais (sem banco). A comparação com o banco está em tests/integration/registro-dados-pessoais.test.ts.
import { describe, expect, it } from "vitest";
import { ROTAS } from "@/lib/navegacao/definicao";
import { LOCAIS, SEM_DADOS_PESSOAIS } from "@/lib/meus-dados/registro";
import { SECOES } from "@/lib/meus-dados/secoes";

describe("registro de dados pessoais", () => {
  it("toda coluna que NÃO entra na cópia tem motivo", () => {
    for (const [tabela, local] of Object.entries(LOCAIS)) {
      for (const [coluna, def] of Object.entries(local.colunas)) {
        if ("entra" in def && def.entra === false) expect(def.motivo.length, `${tabela}.${coluna}`).toBeGreaterThan(10);
      }
    }
  });

  it("toda tabela com coluna que entra na cópia aponta para uma seção que existe", () => {
    const ids = new Set(SECOES.map((s) => s.id));
    for (const [tabela, local] of Object.entries(LOCAIS)) {
      const entra = Object.values(local.colunas).some((c) => "entra" in c && c.entra);
      if (entra) {
        expect(local.secao, tabela).toBeDefined();
        expect(ids.has(local.secao!), tabela).toBe(true);
      }
    }
  });

  it("nenhuma tabela está nos dois lugares, e toda tabela fora de LOCAIS tem motivo", () => {
    for (const [tabela, motivo] of Object.entries(SEM_DADOS_PESSOAIS)) {
      expect(LOCAIS[tabela], tabela).toBeUndefined();
      expect(motivo.length, tabela).toBeGreaterThan(10);
    }
  });

  it("as classificações operacionais do Louvor constam como 'não entram', com o motivo (RF-024)", () => {
    for (const t of ["restricoes_mes", "excecoes_acumulo", "excecoes_do_lider", "grupos_familiares", "integrantes_grupo", "dependencias_pessoas"]) {
      const algumaNaoEntra = Object.values(LOCAIS[t].colunas).some((c) => "entra" in c && c.entra === false && /Louvor/.test(c.motivo));
      expect(algumaNaoEntra, t).toBe(true);
    }
  });

  it("toda seção cita só telas que existem no mapa de rotas", () => {
    const padroes = new Set(ROTAS.map((r) => r.padrao));
    for (const s of SECOES) for (const caminho of s.caminhos) expect(padroes.has(caminho), `${s.id}: ${caminho}`).toBe(true);
  });

  it("as onze seções têm os três textos preenchidos", () => {
    expect(SECOES).toHaveLength(11);
    for (const s of SECOES) {
      expect(s.titulo.length).toBeGreaterThan(3);
      expect(s.paraQueServe.length).toBeGreaterThan(20);
      expect(s.comoCorrigirOuApagar.length).toBeGreaterThan(20);
    }
  });
});

// T018 (006): o catálogo único dos tipos de regra. Para cada tipo, campos, esquema e texto falam dos
// mesmos parâmetros, as classificações permitidas seguem a matriz da Decisão 3, e o texto das 12 regras
// padrão é IDÊNTICO ao da 005 (referencia-005/textos-regras.json), menos nas duas que a 036 mudou.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { validarRegra } from "@/lib/louvor/conjunto-regras";
import { regrasPadraoDoConjunto, REGRAS_PADRAO_LOUVOR } from "@/lib/louvor/regras-padrao";
import {
  apareceNaTela, CATALOGO, chaveDaRegra, descreverRegra, descritorOuNulo, camposVisiveis, normalizarParametros, TERMOS_DA_ORDEM,
} from "@/lib/louvor/tipos-regra";
import type { RegraDoConjunto } from "@/lib/louvor/tipos";

const doConjunto = (codigo: string) => regrasPadraoDoConjunto().find((r) => r.codigo === codigo)!;
const com = (r: RegraDoConjunto, mudanca: Partial<RegraDoConjunto>): RegraDoConjunto => ({ ...r, ...mudanca });
const comParametros = (r: RegraDoConjunto, p: Record<string, unknown>): RegraDoConjunto => ({ ...r, parametros: { ...r.parametros, ...p } });

describe("catálogo de tipos de regra", () => {
  it("tem 12 chaves únicas e cada regra padrão cai em uma delas", () => {
    expect(CATALOGO).toHaveLength(12);
    expect(new Set(CATALOGO.map((d) => d.chave)).size).toBe(12);
    const chaves = REGRAS_PADRAO_LOUVOR.map((r) => chaveDaRegra(r));
    expect(chaves.every((c) => c !== null)).toBe(true);
    expect(new Set(chaves).size).toBe(12); // as 12 regras padrão ocupam as 12 chaves, uma cada
  });

  it("campos, fixos e esquema falam dos mesmos parâmetros (o exemplo é válido e completo)", () => {
    for (const d of CATALOGO) {
      const nomes = [...d.campos.map((c) => c.nome), ...Object.keys(d.fixos), ...Object.keys(d.semEfeito ?? {})].sort();
      expect(Object.keys(d.exemplo).sort(), d.chave).toEqual(nomes);
      expect(d.esquema.safeParse(d.exemplo).success, d.chave).toBe(true);
      // Parâmetro a mais é recusado (esquema estrito)
      expect(d.esquema.safeParse({ ...d.exemplo, inventado: 1 }).success, d.chave).toBe(false);
      // Cada campo tem rótulo e ajuda em português
      for (const c of d.campos) {
        expect(c.rotulo.length, `${d.chave}.${c.nome}`).toBeGreaterThan(3);
        expect(c.ajuda.length, `${d.chave}.${c.nome}`).toBeGreaterThan(10);
      }
    }
  });

  it("as classificações permitidas seguem a matriz da Decisão 3", () => {
    const permitidas = Object.fromEntries(CATALOGO.map((d) => [d.chave, d.classificacoesPermitidas]));
    expect(permitidas["limite_participacoes/funcao"]).toEqual(["obrigatoria", "preferencia"]);
    expect(permitidas["limite_participacoes/pessoa"]).toEqual(["obrigatoria", "preferencia"]);
    for (const chave of ["elegibilidade", "composicao_sexo", "excecao_acumulo", "dependencia_pessoas", "prioridade_preenchimento/ordem_de_conflito"]) {
      expect(permitidas[chave], chave).toEqual(["obrigatoria"]);
    }
    for (const chave of ["afinidade_familiar", "prioridade_preenchimento/equilibrio", "prioridade_preenchimento/audio",
      "prioridade_preenchimento/instrumento_antes_audio", "prioridade_preenchimento/dependente_no_audio"]) {
      expect(permitidas[chave], chave).toEqual(["preferencia"]);
    }
    // A classificação padrão de cada regra padrão é uma das permitidas
    for (const r of REGRAS_PADRAO_LOUVOR) expect(descritorOuNulo(r)!.classificacoesPermitidas).toContain(r.classificacao);
  });

  it("só o limite por função admite várias regras; os essenciais são os cinco esperados, com motivo", () => {
    expect(CATALOGO.filter((d) => d.admiteVarias).map((d) => d.chave)).toEqual(["limite_participacoes/funcao"]);
    const essenciais = CATALOGO.filter((d) => d.essencial).map((d) => d.chave).sort();
    expect(essenciais).toEqual(["composicao_sexo", "dependencia_pessoas", "elegibilidade", "excecao_acumulo", "prioridade_preenchimento/ordem_de_conflito"]);
    for (const d of CATALOGO.filter((x) => x.essencial)) expect(d.essencial!.motivo.length).toBeGreaterThan(20);
  });

  it("o texto das regras padrão é idêntico ao da 005, menos nas duas que a 036 mudou", () => {
    const referencia = JSON.parse(readFileSync(join(process.cwd(), "tests/unit/louvor/referencia-005/textos-regras.json"), "utf8")) as Record<string, string>;
    const mudadas = ["elegibilidade", "composicao_vocal"];
    for (const r of REGRAS_PADRAO_LOUVOR.filter((x) => !mudadas.includes(x.codigo))) expect(descreverRegra(r), r.codigo).toBe(referencia[r.codigo]);
    expect(descreverRegra(doConjunto("elegibilidade"))).toMatch(/principal vem sempre primeiro; quem a tem como secundária só entra quando/);
    expect(descreverRegra(doConjunto("composicao_vocal"))).not.toMatch(/Vocal 3/);
  });

  it("o que não muda a geração sai da tela, mas o valor gravado continua válido e preservado (036)", () => {
    const semEfeito = Object.fromEntries(CATALOGO.filter((d) => d.semEfeito).map((d) => [d.chave, Object.keys(d.semEfeito!)]));
    expect(semEfeito).toEqual({
      composicao_sexo: ["funcao_excluida"],
      "prioridade_preenchimento/audio": ["nao_ultrapassar_limite_para_segunda"],
      "prioridade_preenchimento/instrumento_antes_audio": ["funcao_audio"],
      "prioridade_preenchimento/dependente_no_audio": ["funcao"],
    });
    expect(REGRAS_PADRAO_LOUVOR.filter((r) => !apareceNaTela(r)).map((r) => r.codigo)).toEqual(["instrumento_antes_audio"]);
    const audio = comParametros(doConjunto("audio_duas_pessoas"), { nao_ultrapassar_limite_para_segunda: false });
    const d = descritorOuNulo(audio)!;
    expect(normalizarParametros(d, audio.parametros, "preferencia").nao_ultrapassar_limite_para_segunda).toBe(false);
    expect(validarRegra(audio, { funcoes: [{ nome: "Áudio", ativa: true }], nomesDePessoas: [] })).toEqual([]);
    expect(descreverRegra(audio)).toMatch(/ninguém passa do limite de participações apenas para preencher a segunda vaga/); // o que o motor faz
  });

  it("com limite um, o texto diz 'uma participação' (singular), em obrigatória, em preferência e na consequência", () => {
    const um = comParametros(doConjunto("limite_mensal"), { preferido: 1 });
    expect(descreverRegra(um)).toContain("uma participação por pessoa");
    expect(descreverRegra(um)).not.toMatch(/uma participações/);
    const obrigatoria = com(um, { classificacao: "obrigatoria" });
    expect(descreverRegra(obrigatoria)).toContain("uma participação por pessoa no mês e é obrigatório");
    const consequencia = descritorOuNulo(obrigatoria)!.afrouxa(obrigatoria, com(obrigatoria, { classificacao: "preferencia" }));
    expect(consequencia).toContain("uma participação por pessoa");
    expect(consequencia).not.toMatch(/uma participações/);
  });

  it("o texto muda junto com os parâmetros e com a classificação", () => {
    expect(descreverRegra(comParametros(doConjunto("limite_mensal"), { preferido: 3 }))).toContain("três participações");
    expect(descreverRegra(com(doConjunto("limite_mensal"), { classificacao: "obrigatoria" }))).toMatch(/é obrigatório: a geração nunca o ultrapassa/);
    const vocal3Preferencia = com(doConjunto("vocal3_complementar"), { classificacao: "preferencia" });
    expect(descreverRegra(vocal3Preferencia)).toMatch(/Por ser uma preferência/);
    expect(descreverRegra(vocal3Preferencia)).not.toMatch(/não ocupa/); // “vagas que não ocupa” só vale em obrigatória
    expect(descreverRegra(comParametros(vocal3Preferencia, { pode_ultrapassar_para: ["vaga_principal"] }))).toMatch(/para preencher vagas principais/);
    expect(descreverRegra(comParametros(doConjunto("vocal3_complementar"), { nao_ocupa_vagas: [], vaga_opcional: false })))
      .toMatch(/Quem tem Vocal 3 como função é escalada no máximo uma vez por mês\. Se a vaga dessa função ficar vazia/);
  });

  it("campos condicionais: ficam ocultos fora da classificação e voltam ao padrão ao normalizar", () => {
    const d = descritorOuNulo(doConjunto("limite_mensal"))!;
    expect(camposVisiveis(d, "preferencia").map((c) => c.nome)).toEqual(["preferido", "pode_ultrapassar_para"]);
    expect(camposVisiveis(d, "obrigatoria").map((c) => c.nome)).toEqual(["preferido"]);
    const normalizado = normalizarParametros(d, { preferido: 3, pode_ultrapassar_para: [] }, "obrigatoria");
    expect(normalizado).toEqual({ escopo: "pessoa", preferido: 3, pode_ultrapassar_para: ["vaga_principal", "audio_minimo"] });

    const f = descritorOuNulo(doConjunto("vocal3_complementar"))!;
    const emPreferencia = normalizarParametros(f, { funcao: "Vocal 3", maximo_por_mes: 1, nao_ocupa_vagas: ["Vocal 1"], pode_ultrapassar_para: ["audio_minimo"] }, "preferencia");
    expect(emPreferencia.nao_ocupa_vagas).toEqual([]); // só vale em obrigatória
    expect(emPreferencia.pode_ultrapassar_para).toEqual(["audio_minimo"]);
    expect(f.esquema.safeParse(emPreferencia).success).toBe(true); // o normalizado é completo, com padrões explícitos
  });
});

describe("afrouxa (consequência em linguagem simples)", () => {
  const d = (codigo: string) => descritorOuNulo(doConjunto(codigo))!;

  it("desativar uma obrigatória afrouxa, com a consequência da regra", () => {
    const antes = doConjunto("vocal3_complementar");
    expect(d("vocal3_complementar").afrouxa(antes, com(antes, { ativa: false }))).toMatch(/Vocal 3 como função poderá ser escalada mais de uma vez por mês/);
    const limite = doConjunto("limite_mensal");
    expect(d("limite_mensal").afrouxa(com(limite, { classificacao: "obrigatoria" }), com(limite, { classificacao: "obrigatoria", ativa: false })))
      .toMatch(/mais de duas vezes no mês/);
  });

  it("obrigatória para preferência afrouxa; preferência para obrigatória (endurecer) não", () => {
    const vocal3 = doConjunto("vocal3_complementar");
    expect(d("vocal3_complementar").afrouxa(vocal3, com(vocal3, { classificacao: "preferencia" }))).toMatch(/poderá ser escalada mais de uma vez por mês/);
    const limite = doConjunto("limite_mensal");
    expect(d("limite_mensal").afrouxa(limite, com(limite, { classificacao: "obrigatoria" }))).toBeNull();
  });

  it("parâmetro menos restritivo afrouxa; mais restritivo não", () => {
    const vocal3 = doConjunto("vocal3_complementar");
    expect(d("vocal3_complementar").afrouxa(vocal3, comParametros(vocal3, { maximo_por_mes: 2 }))).toMatch(/mais vezes por mês/);
    expect(d("vocal3_complementar").afrouxa(vocal3, comParametros(vocal3, { maximo_por_mes: 0 }))).toBeNull();
    expect(d("vocal3_complementar").afrouxa(vocal3, comParametros(vocal3, { nao_ocupa_vagas: ["Vocal 1"] }))).toMatch(/poderá ocupar Ministro de Louvor e Vocal 2/);
    const acumulo = doConjunto("uma_funcao_por_culto");
    expect(d("uma_funcao_por_culto").afrouxa(acumulo, comParametros(acumulo, { maximo_vagas_por_culto: 2 }))).toMatch(/duas vagas ou mais no mesmo culto/);
    const composicao = doConjunto("composicao_vocal");
    expect(d("composicao_vocal").afrouxa(composicao, comParametros(composicao, { feminino: 1, masculino: 2 }))).toMatch(/menos vozes/);
    expect(d("composicao_vocal").afrouxa(composicao, comParametros(composicao, { feminino: 3, masculino: 0 }))).toMatch(/menos vozes/);
    const limite = com(doConjunto("limite_mensal"), { classificacao: "obrigatoria" });
    expect(d("limite_mensal").afrouxa(limite, comParametros(limite, { preferido: 3 }))).toMatch(/até três vezes/);
    expect(d("limite_mensal").afrouxa(limite, comParametros(limite, { preferido: 1 }))).toBeNull();
  });

  it("regras que já são preferência nunca pedem confirmação", () => {
    const afinidade = doConjunto("afinidade_familiar");
    expect(d("afinidade_familiar").afrouxa(afinidade, com(afinidade, { ativa: false }))).toBeNull();
    const equilibrio = doConjunto("equilibrio");
    expect(d("equilibrio").afrouxa(equilibrio, com(equilibrio, { ativa: false }))).toBeNull();
  });

  it("a ordem de prioridade reflete os termos do motor", () => {
    expect(TERMOS_DA_ORDEM).toHaveLength(5);
  });
});

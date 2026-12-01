// T087 (006): validar o arquivo de regras devolvido pela IA. Um teste por linha da tabela de
// contracts/arquivo-regras.md §3, com a mensagem, a regra e o campo. Só dados fictícios.
import { describe, expect, it } from "vitest";
import { arquivoEmTexto, type ArquivoDeRegras, exportarConjunto, extrairTexto, validarArquivo, type ContextoDeImportacao } from "@/lib/louvor/arquivo-regras";
import { compararConjuntos, haMudancas } from "@/lib/louvor/diferencas";
import { regrasPadraoDoConjunto } from "@/lib/louvor/regras-padrao";

const FUNCOES = ["Áudio", "Ministro de Louvor", "Vocal", "Vocal 3", "Teclado", "Bateria", "Baixo", "Guitarra", "Violão"].map((nome) => ({ nome, ativa: true }));
const base = regrasPadraoDoConjunto();
const CONTEXTO: ContextoDeImportacao = {
  funcoes: FUNCOES, nomesDePessoas: ["Zélia Quintana", "Ênio Valadares"], base, vigente: base, codigosJaUsados: base.map((r) => r.codigo),
};

const arquivoPadrao = (): ArquivoDeRegras => exportarConjunto(base);
/** Um arquivo com a alteração dada (função que recebe o arquivo e devolve o objeto a serializar). */
const comAlteracao = (f: (a: ArquivoDeRegras) => unknown): string => JSON.stringify(f(arquivoPadrao()));
const regraDe = (a: ArquivoDeRegras, codigo: string) => a.regras.find((r) => r.codigo === codigo)!;
const mensagens = (texto: string, contexto = CONTEXTO) => {
  const r = validarArquivo(texto, contexto);
  return r.ok ? [] : r.erros.map((e) => e.mensagem);
};

describe("extrairTexto", () => {
  it("aceita texto dentro de uma cerca de código de Markdown e recusa explicação em volta", () => {
    expect(extrairTexto("```json\n{\"a\":1}\n```")).toEqual({ ok: true, texto: "{\"a\":1}" });
    expect(extrairTexto("  ```\n{\"a\":1}\n```  ")).toEqual({ ok: true, texto: "{\"a\":1}" });
    expect(extrairTexto("Aqui está o arquivo:\n```json\n{}\n```")).toEqual({ ok: true, texto: "Aqui está o arquivo:\n```json\n{}\n```" });
  });

  it("recusa vazio e texto com mais de 100 KB", () => {
    expect(extrairTexto("   \n  ")).toEqual({ ok: false, erro: "O arquivo está vazio." });
    const r = extrairTexto("x".repeat(100 * 1024 + 1));
    expect(r).toEqual({ ok: false, erro: "O arquivo é grande demais (máximo 100 KB)." });
  });
});

describe("validarArquivo", () => {
  it("ida e volta: o arquivo exportado, sem mexer, é aceito e não traz diferenças", () => {
    const r = validarArquivo(arquivoEmTexto(arquivoPadrao()), CONTEXTO);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.regras).toHaveLength(12);
      expect(haMudancas(compararConjuntos(base, r.regras))).toBe(false);
    }
  });

  it("a resposta da IA dentro de uma cerca de código também é aceita", () => {
    expect(validarArquivo(`\`\`\`json\n${arquivoEmTexto(arquivoPadrao())}\`\`\``, CONTEXTO).ok).toBe(true);
  });

  it("1. arquivo vazio", () => {
    expect(mensagens("")).toEqual(["O arquivo está vazio."]);
  });

  it("2. texto que não é JSON, ou JSON que não é um objeto", () => {
    const dica = "O texto não é um arquivo de regras válido. Copie só o trecho que começa em { e termina em }.";
    expect(mensagens("Claro! Aqui estão as regras: {")).toEqual([dica]);
    expect(mensagens("[1, 2]")).toEqual([dica]);
  });

  it("3. formato e versão do formato", () => {
    expect(mensagens(comAlteracao((a) => ({ ...a, formato: "outro" })))).toContain("Este arquivo não parece ser um arquivo de regras do Louvor.");
    expect(mensagens(comAlteracao((a) => ({ ...a, versao_formato: 2 })))).toContain("Este arquivo foi feito para uma versão mais nova do formato (2).");
    expect(mensagens(comAlteracao((a) => ({ ...a, versao_formato: "1" })))[0]).toMatch(/não informa a versão do formato/);
  });

  it("4. campos desconhecidos em qualquer nível (arquivo, regra e parâmetros) e campos que faltam", () => {
    expect(mensagens(comAlteracao((a) => ({ ...a, autor: "x" })))).toContain("O arquivo tem o campo “autor”, que não existe no arquivo de regras.");
    expect(mensagens(comAlteracao((a) => { (regraDe(a, "limite_mensal") as unknown as Record<string, unknown>).idade = 30; return a; })))
      .toContain("Regra “limite_mensal”: o campo “idade” não existe no arquivo de regras.");
    expect(mensagens(comAlteracao((a) => { (regraDe(a, "limite_mensal").parametros as Record<string, unknown>).idade = 30; return a; })))
      .toContain("Regra “limite_mensal”: o campo “idade” não existe nesta regra.");
    expect(mensagens(comAlteracao((a) => { delete (regraDe(a, "limite_mensal") as Partial<unknown> as Record<string, unknown>).ordem; return a; })))
      .toContain("Regra “limite_mensal”: falta o campo “ordem”.");
    // A observação pode faltar: vale como sem observação
    expect(validarArquivo(comAlteracao((a) => { delete (regraDe(a, "limite_mensal") as unknown as Record<string, unknown>).observacao; return a; }), CONTEXTO).ok).toBe(true);
  });

  it("5. tipo desconhecido explica que exige desenvolvimento", () => {
    const m = mensagens(comAlteracao((a) => ({ ...a, regras: [...a.regras, { codigo: "nova_agenda", tipo: "agenda", classificacao: "preferencia", parametros: {}, ordem: 13, ativa: true, observacao: null }] })));
    expect(m).toContain("Regra “nova_agenda”: o tipo da regra não é conhecido. Um tipo novo de regra exige desenvolvimento do aplicativo e não pode ser criado por aqui.");
  });

  it("6. classificação não permitida para o tipo", () => {
    expect(mensagens(comAlteracao((a) => { regraDe(a, "composicao_vocal").classificacao = "preferencia"; return a; })))
      .toContain("Regra “composicao_vocal”, campo “Classificação”: esta regra é sempre obrigatória e a classificação não pode ser trocada.");
    expect(mensagens(comAlteracao((a) => { regraDe(a, "limite_mensal").classificacao = "talvez" as never; return a; }))[0]).toMatch(/use “obrigatoria” ou “preferencia”/);
  });

  it("7. parâmetros inválidos pelo catálogo", () => {
    expect(mensagens(comAlteracao((a) => { regraDe(a, "limite_mensal").parametros.preferido = -1; return a; })))
      .toContain("Regra “limite_mensal”, campo “Limite de participações por pessoa no mês”: informe um número de 0 a 10.");
  });

  it("8. código repetido ou fora do formato; mudar o tipo de uma regra que já existe; reaproveitar código de outra versão", () => {
    expect(mensagens(comAlteracao((a) => ({ ...a, regras: [...a.regras, { ...regraDe(a, "afinidade_familiar"), ordem: 13 }] }))))
      .toContain("O código “afinidade_familiar” aparece duas vezes.");
    expect(mensagens(comAlteracao((a) => { regraDe(a, "limite_mensal").codigo = "Limite 2"; return a; }))[0]).toMatch(/O código “Limite 2” é inválido/);
    expect(mensagens(comAlteracao((a) => { regraDe(a, "afinidade_familiar").tipo = "elegibilidade"; regraDe(a, "afinidade_familiar").parametros = { somente_resposta: "disponivel", exigir_participante_ativo: true, exigir_aptidao: true }; return a; })))
      .toContain("Regra “afinidade_familiar”: o tipo não pode mudar.");
    // Código que existiu numa versão antiga (não está na base) não pode ser reaproveitado
    const contexto = { ...CONTEXTO, codigosJaUsados: [...CONTEXTO.codigosJaUsados, "limite_antigo_1"] };
    const nova = comAlteracao((a) => ({ ...a, regras: [...a.regras, { codigo: "limite_antigo_1", tipo: "limite_participacoes", classificacao: "obrigatoria", ordem: 13, ativa: true, observacao: null,
      parametros: { escopo: "funcao", funcao: "Áudio", maximo_por_mes: 1, nao_ocupa_vagas: [], completa_composicao: false, vaga_opcional: false, pode_ultrapassar_para: [] } }] }));
    expect(mensagens(nova, contexto)).toContain("Regra “limite_antigo_1”: este código já foi usado em outra versão e não pode ser reaproveitado. Use um código novo.");
    expect(validarArquivo(nova, CONTEXTO).ok).toBe(true); // com código inédito, é aceita
  });

  it("9. função inexistente no ministério", () => {
    expect(mensagens(comAlteracao((a) => { regraDe(a, "vocal3_complementar").parametros.funcao = "Contrabaixo"; return a; })))
      .toContain("Regra “vocal3_complementar”, campo “Função”: a função “Contrabaixo” não existe neste ministério.");
  });

  it("10. regra essencial ausente do arquivo ou desativada", () => {
    expect(mensagens(comAlteracao((a) => ({ ...a, regras: a.regras.filter((r) => r.codigo !== "elegibilidade") }))))
      .toContain("A regra essencial “elegibilidade” não está no arquivo ou está desativada.");
    expect(mensagens(comAlteracao((a) => { regraDe(a, "elegibilidade").ativa = false; return a; })))
      .toContain("Regra “elegibilidade”: esta regra é essencial (“Quem pode ser escalada”) e não pode ser desativada.");
  });

  it("11. nome de participante na observação", () => {
    expect(mensagens(comAlteracao((a) => { regraDe(a, "limite_mensal").observacao = "Pedido da Zélia."; return a; })))
      .toContain("Regra “limite_mensal”, campo “Observação”: cita o nome de um participante. Remova-o: as regras não podem trazer nomes de pessoas.");
  });

  it("12. demais verificações do conjunto: uma regra por chave, mais de 60 regras", () => {
    expect(mensagens(comAlteracao((a) => ({ ...a, regras: [...a.regras, { ...regraDe(a, "afinidade_familiar"), codigo: "afinidade_2", ordem: 13 }] }))))
      .toContain("Regra “afinidade_2”: já existe uma regra ativa de “Afinidade familiar” (“afinidade_familiar”). Edite a existente.");
    const muitas = comAlteracao((a) => ({ ...a, regras: [...a.regras, ...Array.from({ length: 50 }, (_, i) => ({ ...regraDe(a, "afinidade_familiar"), codigo: `afinidade_${i + 10}`, ativa: false, ordem: 20 + i }))] }));
    expect(mensagens(muitas)).toContain("O conjunto tem regras demais (máximo 60).");
  });

  it("todos os problemas vêm numa só resposta, e nada é importado", () => {
    const r = validarArquivo(comAlteracao((a) => {
      regraDe(a, "limite_mensal").parametros.preferido = -1;
      regraDe(a, "vocal3_complementar").parametros.funcao = "Contrabaixo";
      regraDe(a, "limite_mensal").observacao = "Zélia";
      return a;
    }), CONTEXTO);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.erros.length).toBeGreaterThanOrEqual(3);
      expect(r.erros.every((e) => e.codigo !== null && /^Regra “/.test(e.mensagem))).toBe(true);
    }
  });

  it("regra da base ausente no arquivo vira DESATIVADA no conjunto final (não some)", () => {
    const r = validarArquivo(comAlteracao((a) => ({ ...a, regras: a.regras.filter((x) => x.codigo !== "afinidade_familiar") })), CONTEXTO);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.regras).toHaveLength(12);
      expect(r.regras.find((x) => x.codigo === "afinidade_familiar")!.ativa).toBe(false);
      expect(compararConjuntos(base, r.regras).find((d) => d.codigo === "afinidade_familiar")!.situacao).toBe("desativada");
    }
  });

  it("regra criada pela IA entra com os parâmetros normalizados e sem a marca de essencial", () => {
    const r = validarArquivo(comAlteracao((a) => ({ ...a, regras: [...a.regras, { codigo: "limite_audio_1", tipo: "limite_participacoes", classificacao: "obrigatoria", ordem: 13, ativa: true, observacao: null,
      parametros: { escopo: "funcao", funcao: "Áudio", maximo_por_mes: 2, nao_ocupa_vagas: [], completa_composicao: false, vaga_opcional: false, pode_ultrapassar_para: ["audio_minimo"] } }] })), CONTEXTO);
    expect(r.ok).toBe(true);
    if (r.ok) {
      const nova = r.regras.find((x) => x.codigo === "limite_audio_1")!;
      expect(nova.essencial).toBe(false);
      expect(nova.parametros.pode_ultrapassar_para).toEqual([]); // obrigatória: o campo de preferência volta ao padrão
      expect(compararConjuntos(base, r.regras).find((d) => d.codigo === "limite_audio_1")!.situacao).toBe("criada");
    }
  });

  it("alterar a classificação de um limite aparece como alteração; afrouxar traz a consequência", () => {
    const r = validarArquivo(comAlteracao((a) => { regraDe(a, "vocal3_complementar").classificacao = "preferencia"; return a; }), CONTEXTO);
    expect(r.ok).toBe(true);
    if (r.ok) {
      const d = compararConjuntos(base, r.regras).find((x) => x.codigo === "vocal3_complementar")!;
      expect(d.situacao).toBe("alterada");
      expect(d.mudancas).toContain("classificação: de obrigatória para preferência");
      expect(d.consequencia).toMatch(/poderá ser escalada mais de uma vez por mês/);
    }
  });
});

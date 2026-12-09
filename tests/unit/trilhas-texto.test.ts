// T004 (feature 019): os textos do progresso na trilha (RF-013, RF-017, RF-019): nunca "0 de 0", "Trilha concluída" acolhedora, "N passos disponíveis".
import { describe, expect, it } from "vitest";
import { primeiroPassoPendente, textoTrilha } from "@/lib/trilhas/texto";

describe("texto da trilha", () => {
  it("sem passos disponíveis: explica, nunca mostra 0 de 0", () => {
    const t = textoTrilha({ disponiveis: 0, concluidos: 0 });
    expect(t.situacao).toBe("sem_passos");
    expect(t.resumo).not.toMatch(/0 de 0/);
    expect(t.resumo).toMatch(/sem passos disponíveis/i);
    expect(t.percentual).toBe(0);
  });
  it("em andamento: '3 de 6' e '6 passos disponíveis'", () => {
    const t = textoTrilha({ disponiveis: 6, concluidos: 3 });
    expect(t.situacao).toBe("em_andamento");
    expect(t.resumo).toBe("3 de 6 passos concluídos");
    expect(t.passos).toBe("6 passos disponíveis");
    expect(t.percentual).toBe(50);
    expect(t.titulo).toBe("");
  });
  it("singular", () => {
    expect(textoTrilha({ disponiveis: 1, concluidos: 0 }).passos).toBe("1 passo disponível");
    expect(textoTrilha({ disponiveis: 1, concluidos: 1 }).resumo).toBe("1 de 1 passo concluído");
  });
  it("tudo concluído: 'Trilha concluída' com mensagem acolhedora, sem nota nem certificado", () => {
    const t = textoTrilha({ disponiveis: 4, concluidos: 4 });
    expect(t.situacao).toBe("concluida");
    expect(t.titulo).toBe("Trilha concluída");
    expect(t.acolhimento).not.toMatch(/nota|certificado|ranking|parabéns/i);
    expect(t.percentual).toBe(100);
  });
  it("início: acolhe e diz que a ordem é uma sugestão", () => {
    expect(textoTrilha({ disponiveis: 3, concluidos: 0 }).acolhimento).toMatch(/sugestão/);
  });
  it("concluídos acima do total ou negativos são contidos", () => {
    expect(textoTrilha({ disponiveis: 2, concluidos: 9 }).resumo).toBe("2 de 2 passos concluídos");
    expect(textoTrilha({ disponiveis: 2, concluidos: -1 }).resumo).toBe("0 de 2 passos concluídos");
  });
  it("o texto para leitor de tela não depende de cor nem de símbolo", () => {
    expect(textoTrilha({ disponiveis: 6, concluidos: 3 }).leitorDeTela).toBe("3 passos concluídos de 6 disponíveis nesta trilha.");
  });
});

describe("Continuar: o primeiro passo ainda não concluído", () => {
  it("acha o primeiro pendente, mesmo com concluídos fora de ordem", () => {
    const passos = [{ id: 1, concluido_em: "x" }, { id: 2, concluido_em: null }, { id: 3, concluido_em: null }];
    expect(primeiroPassoPendente(passos)?.id).toBe(2);
  });
  it("tudo concluído ou sem passos: nenhum", () => {
    expect(primeiroPassoPendente([{ concluido_em: "x" }])).toBeNull();
    expect(primeiroPassoPendente([])).toBeNull();
  });
});

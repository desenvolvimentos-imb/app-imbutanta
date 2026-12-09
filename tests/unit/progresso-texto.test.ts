// T003 (feature 017): o texto do resumo é o mesmo em todas as telas e nunca mostra "0 de 0".
import { describe, expect, it } from "vitest";
import { textoProgresso } from "@/lib/progresso/texto";

describe("textoProgresso", () => {
  it("mostra 'X de Y concluídos', o texto para leitor de tela e a nota sobre estudos novos", () => {
    const t = textoProgresso({ total: 12, concluidos: 5 });
    expect(t.resumo).toBe("5 de 12 concluídos");
    expect(t.leitorDeTela).toBe("5 estudos concluídos de 12 disponíveis agora.");
    expect(t.nota).toBe("12 estudos disponíveis agora. O percentual pode diminuir quando entram estudos novos.");
    expect(t.percentual).toBe(42);
    expect(t.situacao).toBe("em_andamento");
    expect(t.acolhimento).toBe("");
  });

  it("não mostra '0 de 0' quando não há estudos: explica", () => {
    const t = textoProgresso({ total: 0, concluidos: 0 });
    expect(t.situacao).toBe("sem_estudos");
    expect(t.resumo).not.toContain("0 de 0");
    expect(t.resumo).toBe("Ainda não há estudos disponíveis");
    expect(t.percentual).toBe(0);
  });

  it("é acolhedor, sem cobrança, quando nada foi concluído", () => {
    const t = textoProgresso({ total: 3, concluidos: 0 });
    expect(t.situacao).toBe("nenhum_concluido");
    expect(t.acolhimento).toMatch(/sem pressa/i);
    expect(t.acolhimento).not.toMatch(/falta|precisa|atrasad|deve/i);
    expect(t.resumo).toBe("0 de 3 concluídos");
  });

  it("usa o singular com 1 estudo", () => {
    expect(textoProgresso({ total: 1, concluidos: 1 }).resumo).toBe("1 de 1 concluído");
    expect(textoProgresso({ total: 1, concluidos: 1 }).leitorDeTela).toBe("1 estudo concluído de 1 disponível agora.");
    expect(textoProgresso({ total: 1, concluidos: 0 }).nota).toMatch(/^1 estudo disponível agora\./);
  });

  it("reconhece quando tudo está concluído", () => {
    const t = textoProgresso({ total: 4, concluidos: 4 });
    expect(t.situacao).toBe("tudo_concluido");
    expect(t.percentual).toBe(100);
  });

  it("nunca deixa os concluídos passarem do total nem ficarem negativos", () => {
    expect(textoProgresso({ total: 3, concluidos: 9 }).resumo).toBe("3 de 3 concluídos");
    expect(textoProgresso({ total: 3, concluidos: -2 }).resumo).toBe("0 de 3 concluídos");
  });
});

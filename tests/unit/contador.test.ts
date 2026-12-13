// Regras do contador de pendências e de notificações (funcionalidade 021): o número visível nunca passa de "99+" para não estourar a
// bolinha, e o texto para leitor de tela é separado do visual: com até 99 traz o número exato; acima disso diz "mais de 99".
import { describe, expect, it } from "vitest";
import { textoDoContador, textoParaLeitor } from "@/components/base/contador-texto";

describe("textoDoContador (o que se vê)", () => {
  it.each([
    [1, "1"],
    [9, "9"],
    [99, "99"],
    [100, "99+"],
    [1234, "99+"],
  ])("%i vira %s", (quantidade, texto) => {
    expect(textoDoContador(quantidade)).toBe(texto);
  });
});

describe("textoParaLeitor (o que o leitor de tela lê)", () => {
  it("usa o singular com 1 e o plural nos demais", () => {
    expect(textoParaLeitor(1, "pendência", "pendências")).toBe("1 pendência");
    expect(textoParaLeitor(2, "pendência", "pendências")).toBe("2 pendências");
    expect(textoParaLeitor(99, "notificação", "notificações")).toBe("99 notificações");
  });
  it("acima de 99 não diz o número exato, diz 'mais de 99'", () => {
    expect(textoParaLeitor(100, "notificação", "notificações")).toBe("mais de 99 notificações");
    expect(textoParaLeitor(250, "pendência", "pendências")).toBe("mais de 99 pendências");
  });
});

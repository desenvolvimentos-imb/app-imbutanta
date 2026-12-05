import { describe, expect, it } from "vitest";
import { formatarTelefone } from "@/lib/telefone/exibir";

describe("formatarTelefone", () => {
  it("brasileiro: (11) 95673-2628", () => {
    expect(formatarTelefone("+5511956732628", "BR")).toBe("(11) 95673-2628");
  });
  it("outros países: formato internacional", () => {
    expect(formatarTelefone("+351912345678", "PT")).toBe("+351 912 345 678");
  });
  it("sem telefone, devolve nulo", () => {
    expect(formatarTelefone(null, null)).toBeNull();
  });
  it("número que a biblioteca não entende volta como veio", () => {
    expect(formatarTelefone("+99912345", "ZZ")).toBe("+99912345");
  });
});

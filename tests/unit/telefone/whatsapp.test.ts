import { describe, expect, it } from "vitest";
import { linkWhatsApp } from "@/lib/telefone/whatsapp";

describe("linkWhatsApp", () => {
  it("monta o link da conversa com os dígitos do número (sem o +)", () => {
    expect(linkWhatsApp("+5511956732628")).toBe("https://wa.me/5511956732628");
    expect(linkWhatsApp("+351912345678")).toBe("https://wa.me/351912345678");
  });
  it("não monta link para número fora do padrão", () => {
    expect(linkWhatsApp("11956732628")).toBeNull();
    expect(linkWhatsApp("+55abc")).toBeNull();
    expect(linkWhatsApp(null)).toBeNull();
    expect(linkWhatsApp("")).toBeNull();
  });
});

// 014 / T064 (RF-015): quando a leitura dos dados falha, a rota de download devolve a tela com a mensagem em português, não entrega arquivo e NÃO
// chega a registrar o download (nenhuma linha em downloads_meus_dados, então o "último download" não muda).
import { beforeEach, describe, expect, it, vi } from "vitest";

const registrarDownload = vi.fn();
const lerMeusDados = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  criarClienteServidor: async () => ({ auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) } }),
}));
vi.mock("@/lib/meus-dados/sessao-recente", () => ({ lerSituacaoEntrada: async () => ({ recente: true, metodo: "password" }) }));
vi.mock("@/lib/meus-dados/consultas", async (original) => {
  const real = await original<typeof import("@/lib/meus-dados/consultas")>();
  return { ...real, lerMeusDados: () => lerMeusDados(), registrarDownload: (f: string) => registrarDownload(f) };
});

import { POST } from "@/app/(titular)/meus-dados/baixar/route";

function pedido(formato: string) {
  const corpo = new FormData();
  corpo.set("formato", formato);
  return new Request("http://localhost:3000/meus-dados/baixar", { method: "POST", body: corpo, headers: { "sec-fetch-site": "same-origin" } });
}

describe("rota de download quando a geração falha", () => {
  beforeEach(() => {
    registrarDownload.mockReset();
    lerMeusDados.mockReset();
  });

  it.each(["leitura", "estruturado"])("leitura indisponível (%s): volta com aviso de falha, sem arquivo e sem registrar", async (formato) => {
    lerMeusDados.mockRejectedValue(new Error("banco fora"));
    const r = await POST(pedido(formato));
    expect(r.status).toBe(303);
    expect(r.headers.get("location")).toBe("http://localhost:3000/meus-dados?alerta=falha");
    expect(r.headers.get("content-disposition")).toBeNull();
    expect(registrarDownload).not.toHaveBeenCalled();
  });

  it("falha ao registrar a data: volta com aviso de falha e não entrega o arquivo", async () => {
    const { respostaFicticia } = await import("./resposta-ficticia");
    lerMeusDados.mockResolvedValue(respostaFicticia());
    registrarDownload.mockResolvedValue({ tipo: "falha" });
    const r = await POST(pedido("estruturado"));
    expect(r.headers.get("location")).toBe("http://localhost:3000/meus-dados?alerta=falha");
    expect(r.headers.get("content-disposition")).toBeNull();
  });
});

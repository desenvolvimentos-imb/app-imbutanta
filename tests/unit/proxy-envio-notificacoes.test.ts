// Feature 015, T074: a rota de envio de notificações é chamada pelo agendador do banco, sem login e sem cookie. O proxy NÃO pode mandá-la para /entrar (307) nem tocar
// na sessão; quem protege a rota é o segredo (a própria rota responde 401). As demais rotas continuam protegidas.
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const renovarSessao = vi.fn();
vi.mock("@/lib/supabase/proxy", () => ({ renovarSessao: (...a: unknown[]) => renovarSessao(...a) }));

import { proxy } from "@/proxy";
import { NextResponse } from "next/server";

beforeEach(() => {
  renovarSessao.mockReset();
  renovarSessao.mockImplementation(async () => ({ resposta: NextResponse.next(), usuario: null }));
});

describe("proxy e a rota de envio de notificações", () => {
  it("deixa a chamada sem cookie e sem login passar, sem redirecionar e sem renovar a sessão", async () => {
    const r = await proxy(new NextRequest("http://localhost:3000/api/notificacoes/enviar", { method: "POST" }));
    expect(r.status).not.toBe(307);
    expect(r.headers.get("location")).toBeNull();
    expect(renovarSessao).not.toHaveBeenCalled();
  });

  it("outras rotas de api e telas continuam exigindo login", async () => {
    for (const caminho of ["/api/notificacoes", "/api/notificacoes/enviar/outra", "/notificacoes", "/conta/notificacoes"]) {
      const r = await proxy(new NextRequest(`http://localhost:3000${caminho}`));
      expect(r.status, caminho).toBe(307);
      expect(r.headers.get("location"), caminho).toContain("/entrar");
    }
  });
});

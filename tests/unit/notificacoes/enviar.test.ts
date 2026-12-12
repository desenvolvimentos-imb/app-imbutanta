// Feature 015, T060: a notificação que atravessa o serviço de entrega (texto genérico) e o envio a vários aparelhos com enviador injetável.
import { describe, expect, it } from "vitest";
import { TIPOS } from "@/lib/notificacoes/tipos";
import { enviarParaAparelhos, montarNotificacao, type Aparelho, type Enviador } from "@/lib/notificacoes/enviar";

const ID = "11111111-1111-4111-8111-111111111111";
const aparelhos: Aparelho[] = [
  { id: "a1", endpoint: "https://push.teste.local/1", chave_p256dh: "P1", chave_auth: "A1" },
  { id: "a2", endpoint: "https://push.teste.local/2", chave_p256dh: "P2", chave_auth: "A2" },
  { id: "a3", endpoint: "https://push.teste.local/3", chave_p256dh: "P3", chave_auth: "A3" },
];

describe("montarNotificacao", () => {
  it("traz só título, corpo genérico, endereço da notificação e etiqueta", () => {
    const n = montarNotificacao("escala_incluida", ID);
    expect(Object.keys(n).sort()).toEqual(["corpo", "etiqueta", "titulo", "url"]);
    expect(n.titulo).toBe("IM Butantã");
    expect(n.corpo).toBe("Você foi escalado(a) para uma nova escala");
    expect(n.url).toBe(`/notificacoes/${ID}`);
    expect(n.etiqueta).toBe(ID);
  });
  it("o teste leva à tela de preferências e tem etiqueta própria", () => {
    const n = montarNotificacao("teste", null);
    expect(n.corpo).toBe("Aviso de teste: está tudo certo");
    expect(n.url).toBe("/conta/notificacoes");
    expect(n.etiqueta).toBe("teste");
  });
  it("nenhum tipo carrega título, nome de pessoa ou de ministério (varredura)", () => {
    const proibidos = ["Retiro de março", "Marta", "Lucas", "Ana", "Louvor", "Recepção"];
    for (const tipo of [...TIPOS, "teste" as const]) {
      const texto = JSON.stringify(montarNotificacao(tipo, ID));
      for (const p of proibidos) expect(texto).not.toContain(p);
    }
  });
  it("rejeita id de notificação que não seja um uuid (o endereço nunca leva texto livre)", () => {
    expect(() => montarNotificacao("estudo_novo", "../../x")).toThrow();
  });
});

describe("enviarParaAparelhos", () => {
  const n = montarNotificacao("informativo_novo", ID);

  it("envia a mesma notificação a todos os aparelhos", async () => {
    const recebidos: { id: string; carga: string }[] = [];
    const enviador: Enviador = async (a, carga) => {
      recebidos.push({ id: a.id, carga });
      return { status: 201 };
    };
    const r = await enviarParaAparelhos(aparelhos, n, enviador);
    expect(r).toEqual({ enviados: 3, remover: [], falhas: [] });
    expect(recebidos.map((x) => x.id)).toEqual(["a1", "a2", "a3"]);
    expect(JSON.parse(recebidos[0].carga)).toEqual(n);
  });

  it("404 e 410 devolvem os ids a remover; os demais continuam", async () => {
    const codigos: Record<string, number> = { a1: 410, a2: 201, a3: 404 };
    const enviador: Enviador = async (a) => ({ status: codigos[a.id] });
    const r = await enviarParaAparelhos(aparelhos, n, enviador);
    expect(r.enviados).toBe(1);
    expect(r.remover.sort()).toEqual(["a1", "a3"]);
  });

  it("outro erro (inclusive exceção) não interrompe os demais e vira só um código, sem endereço nem chave", async () => {
    const enviador: Enviador = async (a) => {
      if (a.id === "a1") throw Object.assign(new Error("falhou " + a.endpoint + " " + a.chave_auth), { statusCode: 500 });
      if (a.id === "a2") throw new Error("rede " + a.endpoint);
      return { status: 201 };
    };
    const r = await enviarParaAparelhos(aparelhos, n, enviador);
    expect(r.enviados).toBe(1);
    expect(r.remover).toEqual([]);
    expect(r.falhas).toEqual(["500", "erro"]);
    expect(JSON.stringify(r)).not.toMatch(/push\.teste\.local|A1|P1/);
  });

  it("sem aparelhos não envia nada", async () => {
    expect(await enviarParaAparelhos([], n, async () => ({ status: 201 }))).toEqual({ enviados: 0, remover: [], falhas: [] });
  });
});

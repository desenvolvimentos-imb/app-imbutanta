// T059 (010): o contato com o YouTube é todo feito pelo SERVIDOR, a partir de um endereço FIXO no código (ou das variáveis
// de ambiente de teste), com a única entrada da pessoa sendo o identificador de 11 caracteres já validado. Aqui: os formatos de
// link aceitos e recusados, a consulta oEmbed e a imagem de pré-visualização, com `fetch` simulado (nada de rede).
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  baixarPrevia,
  consultarOembed,
  dimensoesJpeg,
  extrairIdYoutube,
  urlDeIncorporacao,
  urlDoVideo,
} from "@/lib/estudos/youtube";
import { jpegMinimo } from "../e2e/ajuda/informativos";

const ID = "dQw4w9WgXcQ";

describe("extrairIdYoutube: formatos aceitos", () => {
  const aceitos: [string, string][] = [
    [`https://www.youtube.com/watch?v=${ID}`, "endereço completo"],
    [`https://youtube.com/watch?v=${ID}`, "sem www"],
    [`https://m.youtube.com/watch?v=${ID}`, "celular"],
    [`https://www.youtube.com/watch?v=${ID}&t=30s`, "com tempo de início"],
    [`https://www.youtube.com/watch?feature=share&v=${ID}&list=PLabc123`, "com lista e outros parâmetros"],
    [`https://youtu.be/${ID}`, "encurtado"],
    [`https://youtu.be/${ID}?si=abcDEF123`, "encurtado com ?si="],
    [`https://youtu.be/${ID}?t=10`, "encurtado com tempo"],
    [`https://youtube.com/shorts/${ID}`, "shorts"],
    [`https://www.youtube.com/embed/${ID}`, "embed"],
    [`https://www.youtube.com/live/${ID}`, "live"],
    [`https://www.youtube-nocookie.com/embed/${ID}`, "nocookie"],
    [`  https://youtu.be/${ID}  `, "com espaços nas pontas"],
    [`HTTPS://WWW.YOUTUBE.COM/watch?v=${ID}`, "maiúsculas no domínio"],
    [`https://youtu.be/${ID}/`, "barra final"],
  ];
  for (const [url, nome] of aceitos) {
    it(`aceita ${nome}`, () => expect(extrairIdYoutube(url), url).toBe(ID));
  }
  it("aceita ids com hífen e sublinhado", () => {
    expect(extrairIdYoutube("https://youtu.be/a-b_c-d_e-f")).toBe("a-b_c-d_e-f");
  });
});

describe("extrairIdYoutube: recusas", () => {
  const recusados: [unknown, string][] = [
    [`https://youtube.com.exemplo.com/watch?v=${ID}`, "domínio parecido (sufixo)"],
    [`https://exemployoutube.com/watch?v=${ID}`, "domínio parecido (prefixo)"],
    [`https://youtu.be.exemplo.com/${ID}`, "youtu.be falso"],
    [`https://vimeo.com/${ID}`, "outra plataforma"],
    [`http://www.youtube.com/watch?v=${ID}`, "http sem criptografia"],
    [`http://youtu.be/${ID}`, "youtu.be em http"],
    ["https://www.youtube.com/@canal", "canal"],
    ["https://www.youtube.com/channel/UC1234567890abcdefghij", "canal por id"],
    ["https://www.youtube.com/playlist?list=PL1234567890", "lista"],
    ["https://www.youtube.com/", "página inicial"],
    ["https://www.youtube.com/watch", "sem v"],
    ["https://www.youtube.com/watch?v=", "v vazio"],
    ["https://youtu.be/", "youtu.be sem id"],
    ["Meu vídeo preferido", "texto que não é link"],
    ["", "vazio"],
    ["   ", "só espaços"],
    [`https://youtu.be/${ID.slice(0, 10)}`, "id com 10 caracteres"],
    [`https://youtu.be/${ID}x`, "id com 12 caracteres"],
    ["https://youtu.be/dQw4w9WgXc!", "caractere inválido no id"],
    ["https://youtu.be/dQw4w9WgXc.", "ponto no id"],
    [`javascript:alert(1)//youtu.be/${ID}`, "javascript:"],
    [`data:text/html,https://youtu.be/${ID}`, "data:"],
    [`https://youtu.be/${ID} https://evil.com`, "dois endereços"],
    [`https://youtu.be/${ID}\nhttps://evil.com`, "quebra de linha"],
    [`https://usuario:senha@youtu.be/${ID}`, "com usuário e senha"],
    [`https://youtu.be:8443/${ID}`, "com porta"],
    [`https://www.youtube.com/watch/${ID}`, "caminho watch com id no caminho"],
    [`https://www.youtube.com/shorts/${ID}/extra`, "caminho com sobra"],
    [`https://www.youtube-nocookie.com/watch?v=${ID}`, "nocookie fora do embed"],
    [`https://music.youtube.com/watch?v=${ID}`, "subdomínio não listado"],
    [null, "nulo"],
    [undefined, "indefinido"],
    [42, "número"],
    [{ toString: () => `https://youtu.be/${ID}` }, "objeto"],
  ];
  for (const [entrada, nome] of recusados) {
    it(`recusa ${nome}`, () => expect(extrairIdYoutube(entrada)).toBeNull());
  }
});

describe("urlDoVideo e urlDeIncorporacao", () => {
  it("montam os endereços fixos a partir do id", () => {
    expect(urlDoVideo(ID)).toBe(`https://www.youtube.com/watch?v=${ID}`);
    expect(urlDeIncorporacao(ID)).toBe(`https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&rel=0&playsinline=1`);
  });
});

const resposta = (corpo: BodyInit | null, init: ResponseInit = {}) => new Response(corpo, init);

describe("consultarOembed", () => {
  const consulta = (fetchSimulado: typeof fetch) => consultarOembed(ID, { fetch: fetchSimulado });

  it("200 com título → disponivel", async () => {
    const f = vi.fn(async () => resposta(JSON.stringify({ title: "Um vídeo qualquer", author_name: "Canal" }), { status: 200 }));
    expect(await consulta(f)).toEqual({ situacao: "disponivel", titulo: "Um vídeo qualquer" });
  });

  it("o título é aparado e cortado em 100 caracteres", async () => {
    const f = async () => resposta(JSON.stringify({ title: `  ${"A".repeat(150)}  ` }), { status: 200 });
    const r = await consulta(f);
    expect(r.situacao).toBe("disponivel");
    expect(r.situacao === "disponivel" && r.titulo.length).toBe(100);
  });

  for (const status of [404, 401, 403]) {
    it(`${status} → indisponivel`, async () => {
      expect(await consulta(async () => resposta("x", { status }))).toEqual({ situacao: "indisponivel" });
    });
  }

  for (const status of [500, 502, 503, 429]) {
    it(`${status} → inconclusivo`, async () => {
      expect(await consulta(async () => resposta("x", { status }))).toEqual({ situacao: "inconclusivo" });
    });
  }

  it("queda de rede → inconclusivo", async () => {
    expect(await consulta(async () => Promise.reject(new TypeError("fetch failed")))).toEqual({ situacao: "inconclusivo" });
  });

  it("tempo esgotado → inconclusivo", async () => {
    const f: typeof fetch = (_url, init) =>
      new Promise((_resolve, rejeitar) => {
        init?.signal?.addEventListener("abort", () => rejeitar(new DOMException("tempo", "TimeoutError")));
      });
    expect(await consultarOembed(ID, { fetch: f, tempoLimiteMs: 20 })).toEqual({ situacao: "inconclusivo" });
  });

  it("resposta grande demais → inconclusivo", async () => {
    const grande = JSON.stringify({ title: "ok", lixo: "x".repeat(200_000) });
    expect(await consulta(async () => resposta(grande, { status: 200 }))).toEqual({ situacao: "inconclusivo" });
  });

  it("200 sem JSON ou sem título → inconclusivo", async () => {
    expect(await consulta(async () => resposta("não é json", { status: 200 }))).toEqual({ situacao: "inconclusivo" });
    expect(await consulta(async () => resposta(JSON.stringify({ outro: 1 }), { status: 200 }))).toEqual({ situacao: "inconclusivo" });
    expect(await consulta(async () => resposta(JSON.stringify({ title: "   " }), { status: 200 }))).toEqual({ situacao: "inconclusivo" });
  });

  it("pede ao host fixo, sem seguir redirecionamento, com tempo limite e só com o id", async () => {
    const f = vi.fn<typeof fetch>(async () => resposta(JSON.stringify({ title: "t" }), { status: 200 }));
    await consulta(f as unknown as typeof fetch);
    const [url, init] = f.mock.calls[0];
    const endereco = new URL(String(url));
    expect(endereco.origin + endereco.pathname).toBe("https://www.youtube.com/oembed");
    expect(endereco.searchParams.get("url")).toBe(`https://www.youtube.com/watch?v=${ID}`);
    expect(endereco.searchParams.get("format")).toBe("json");
    expect(init?.redirect).toBe("error");
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  describe("variáveis de ambiente de teste", () => {
    afterEach(() => vi.unstubAllEnvs());
    it("YOUTUBE_OEMBED_URL troca o endereço-base (e só ela)", async () => {
      vi.stubEnv("YOUTUBE_OEMBED_URL", "http://127.0.0.1:4010/oembed");
      const f = vi.fn<typeof fetch>(async () => resposta(JSON.stringify({ title: "t" }), { status: 200 }));
      await consulta(f as unknown as typeof fetch);
      expect(String(f.mock.calls[0][0]).startsWith("http://127.0.0.1:4010/oembed?")).toBe(true);
    });
  });
});

describe("baixarPrevia", () => {
  const jpeg = jpegMinimo();
  const jpegDe = (tamanho: number) => Buffer.concat([jpeg, Buffer.alloc(Math.max(0, tamanho - jpeg.length), 0)]);
  const caminho = (url: RequestInfo | URL) => new URL(String(url)).pathname;

  it("usa a maxresdefault quando pesa até 150 KB", async () => {
    const f = vi.fn<typeof fetch>(async () => resposta(jpegDe(100_000), { status: 200 }));
    const r = await baixarPrevia(ID, { fetch: f as unknown as typeof fetch });
    expect(r).not.toBeNull();
    expect(r!.bytes.length).toBe(100_000);
    expect(f).toHaveBeenCalledTimes(1);
    expect(caminho(f.mock.calls[0][0])).toBe(`/vi/${ID}/maxresdefault.jpg`);
  });

  it("acima de 150 KB cai para a mqdefault", async () => {
    const f = vi.fn(async (url: RequestInfo | URL) =>
      caminho(url).endsWith("maxresdefault.jpg") ? resposta(jpegDe(150 * 1024 + 1), { status: 200 }) : resposta(jpegDe(20_000), { status: 200 }),
    );
    const r = await baixarPrevia(ID, { fetch: f as unknown as typeof fetch });
    expect(r!.bytes.length).toBe(20_000);
    expect(f.mock.calls.map((c) => caminho(c[0]))).toEqual([`/vi/${ID}/maxresdefault.jpg`, `/vi/${ID}/mqdefault.jpg`]);
  });

  it("exatamente 150 KB ainda vale", async () => {
    const f = async () => resposta(jpegDe(150 * 1024), { status: 200 });
    const r = await baixarPrevia(ID, { fetch: f as unknown as typeof fetch });
    expect(r!.bytes.length).toBe(150 * 1024);
  });

  it("404 na maxresdefault cai para a mqdefault", async () => {
    const f = async (url: RequestInfo | URL) =>
      caminho(url).endsWith("maxresdefault.jpg") ? resposta("não existe", { status: 404 }) : resposta(jpegDe(15_000), { status: 200 });
    expect((await baixarPrevia(ID, { fetch: f as unknown as typeof fetch }))!.bytes.length).toBe(15_000);
  });

  it("resposta sem a assinatura FF D8 FF é recusada (e tenta a outra)", async () => {
    const f = vi.fn(async (url: RequestInfo | URL) =>
      caminho(url).endsWith("maxresdefault.jpg") ? resposta(Buffer.from("<html>não sou imagem</html>"), { status: 200 }) : resposta(jpegDe(15_000), { status: 200 }),
    );
    const r = await baixarPrevia(ID, { fetch: f as unknown as typeof fetch });
    expect(r!.bytes.length).toBe(15_000);
    // as duas sem assinatura: sem prévia
    const g = async () => resposta(Buffer.from("GIF89a..."), { status: 200 });
    expect(await baixarPrevia(ID, { fetch: g as unknown as typeof fetch })).toBeNull();
  });

  it("sem nenhuma imagem (404, erro, queda de rede) devolve null, sem lançar", async () => {
    expect(await baixarPrevia(ID, { fetch: (async () => resposta("x", { status: 404 })) as unknown as typeof fetch })).toBeNull();
    expect(await baixarPrevia(ID, { fetch: (async () => resposta("x", { status: 500 })) as unknown as typeof fetch })).toBeNull();
    expect(await baixarPrevia(ID, { fetch: (async () => Promise.reject(new TypeError("fetch failed"))) as unknown as typeof fetch })).toBeNull();
  });

  it("devolve as dimensões reais do JPEG", async () => {
    const r = await baixarPrevia(ID, { fetch: (async () => resposta(jpegDe(1000), { status: 200 })) as unknown as typeof fetch });
    expect(r).toMatchObject({ largura: 8, altura: 8 });
  });

  it("não segue redirecionamento e usa o host fixo; a variável de teste troca só o endereço-base", async () => {
    const f = vi.fn<typeof fetch>(async () => resposta(jpegDe(1000), { status: 200 }));
    await baixarPrevia(ID, { fetch: f as unknown as typeof fetch });
    const [url, init] = f.mock.calls[0];
    expect(new URL(String(url)).origin).toBe("https://i.ytimg.com");
    expect(init?.redirect).toBe("error");
    vi.stubEnv("YOUTUBE_IMAGENS_URL", "http://127.0.0.1:4010");
    try {
      const g = vi.fn<typeof fetch>(async () => resposta(jpegDe(1000), { status: 200 }));
      await baixarPrevia(ID, { fetch: g as unknown as typeof fetch });
      expect(new URL(String(g.mock.calls[0][0])).origin).toBe("http://127.0.0.1:4010");
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe("dimensoesJpeg", () => {
  it("lê largura e altura do marcador de quadro", () => {
    expect(dimensoesJpeg(jpegMinimo())).toEqual({ largura: 8, altura: 8 });
  });
  it("devolve null para lixo", () => {
    expect(dimensoesJpeg(Buffer.from("nada"))).toBeNull();
    expect(dimensoesJpeg(Buffer.from([0xff, 0xd8, 0xff]))).toBeNull();
  });
});

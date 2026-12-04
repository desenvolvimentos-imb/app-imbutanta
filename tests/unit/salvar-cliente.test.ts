// T070 (010): a orquestração do botão Salvar com as ações SIMULADAS: as imagens novas sobem UMA POR VEZ e EM ORDEM, o conteúdo só é
// salvo depois de todas; falha no envio não salva e guarda o que já subiu (a nova tentativa não reenvia); `imagem_nao_encontrada`
// reenvia uma vez; falha de rede vira a mensagem de "Sem conexão" sem perder nada.
import { describe, expect, it, vi } from "vitest";
import { adicionarBloco, definirCapa, adicionarFotos, estadoInicial, editarTexto, type EstadoEditor } from "@/lib/estudos/editor";
import { salvarComImagens, MENSAGEM_SEM_CONEXAO, type AcoesDoSalvar, type ImagemLocal } from "@/lib/estudos/salvar-cliente";

const ID_BLOCO = ["00000000-0000-4000-8000-0000000000b1", "00000000-0000-4000-8000-0000000000b2"];
let n = 0;
const proximoId = () => ID_BLOCO[n++ % 2];
const local = (papel: "capa" | "foto" = "foto"): ImagemLocal => ({
  papel,
  leitura: new Blob(["leitura"]),
  miniatura: papel === "capa" ? new Blob(["mini"]) : undefined,
  largura: 8,
  altura: 8,
});

function estadoComDuasFotosECapa(): { estado: EstadoEditor; locais: Record<string, ImagemLocal> } {
  n = 0;
  let e = estadoInicial({ titulo: "T", resumo: "R" });
  e = adicionarBloco(e, "texto", proximoId);
  e = editarTexto(e, ID_BLOCO[0], "Texto");
  e = adicionarBloco(e, "fotos", proximoId);
  e = definirCapa(e, { imagemId: "local-capa", descricao: "Capa", previaUrl: null });
  e = adicionarFotos(e, ID_BLOCO[1], [
    { imagemId: "local-1", descricao: "Foto 1", legenda: "", previaUrl: null },
    { imagemId: "local-2", descricao: "Foto 2", legenda: "", previaUrl: null },
  ]);
  const locais = { "local-capa": local("capa"), "local-1": local(), "local-2": local() };
  return { estado: e, locais };
}

function acoes(opcoes: { falhaNoEnvio?: number; salvar?: AcoesDoSalvar["salvarEstudo"] } = {}) {
  let enviadas = 0;
  const ordem: string[] = [];
  const enviarImagem = vi.fn<AcoesDoSalvar["enviarImagem"]>(async (dados) => {
    enviadas += 1;
    ordem.push(`${dados.papel}#${enviadas}`);
    if (opcoes.falhaNoEnvio === enviadas) return { ok: false, erro: "A imagem não pôde ser guardada." };
    return { ok: true, id: `servidor-${enviadas}` };
  });
  const salvarEstudo = vi.fn<AcoesDoSalvar["salvarEstudo"]>(opcoes.salvar ?? (async () => ({ ok: true, id: "estudo-1" })));
  return { enviarImagem, salvarEstudo, ordem };
}

describe("salvarComImagens", () => {
  it("envia as imagens uma por vez, em ordem (capa primeiro), e só depois salva, trocando os ids locais pelos do servidor", async () => {
    const { estado, locais } = estadoComDuasFotosECapa();
    const a = acoes();
    const r = await salvarComImagens({ estado, escopo: "geral", id: undefined, locais, enviadas: {}, acoes: a });
    expect(r.ok).toBe(true);
    expect(a.ordem).toEqual(["capa#1", "foto#2", "foto#3"]);
    expect(a.salvarEstudo).toHaveBeenCalledTimes(1);
    const entrada = a.salvarEstudo.mock.calls[0][0] as { capa: { imagemId: string }; blocos: { tipo: string; fotos?: { imagemId: string }[] }[]; escopo?: string };
    expect(entrada.escopo).toBe("geral");
    expect(entrada.capa.imagemId).toBe("servidor-1");
    expect(entrada.blocos[1].fotos!.map((f) => f.imagemId)).toEqual(["servidor-2", "servidor-3"]);
    expect(r.ok && r.id).toBe("estudo-1");
  });

  it("falha no envio da 2ª imagem NÃO salva, devolve o erro e guarda o que já subiu", async () => {
    const { estado, locais } = estadoComDuasFotosECapa();
    const a = acoes({ falhaNoEnvio: 2 });
    const r = await salvarComImagens({ estado, escopo: "geral", id: undefined, locais, enviadas: {}, acoes: a });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.erro).toBe("A imagem não pôde ser guardada.");
    expect(a.salvarEstudo).not.toHaveBeenCalled();
    expect(a.enviarImagem).toHaveBeenCalledTimes(2); // parou na que falhou
    expect(r.enviadas).toEqual({ "local-capa": "servidor-1" });
  });

  it("a nova tentativa NÃO reenvia as que já subiram", async () => {
    const { estado, locais } = estadoComDuasFotosECapa();
    const primeira = acoes({ falhaNoEnvio: 2 });
    const r1 = await salvarComImagens({ estado, escopo: "geral", id: undefined, locais, enviadas: {}, acoes: primeira });
    const segunda = acoes();
    const r2 = await salvarComImagens({ estado, escopo: "geral", id: undefined, locais, enviadas: r1.enviadas, acoes: segunda });
    expect(r2.ok).toBe(true);
    expect(segunda.enviarImagem).toHaveBeenCalledTimes(2); // só as fotos 1 e 2
    const enviadas = segunda.enviarImagem.mock.calls.map((c) => c[0].papel);
    expect(enviadas).toEqual(["foto", "foto"]);
    const entrada = segunda.salvarEstudo.mock.calls[0][0] as { capa: { imagemId: string } };
    expect(entrada.capa.imagemId).toBe("servidor-1"); // a capa da primeira tentativa
  });

  it("imagem_nao_encontrada do banco reenvia as imagens UMA vez e tenta salvar de novo", async () => {
    const { estado, locais } = estadoComDuasFotosECapa();
    let chamadas = 0;
    const a = acoes({
      salvar: async () => {
        chamadas += 1;
        return chamadas === 1 ? { ok: false, erro: "Uma imagem expirou.", codigo: "imagem_nao_encontrada" } : { ok: true, id: "estudo-1" };
      },
    });
    const r = await salvarComImagens({ estado, escopo: "geral", id: undefined, locais, enviadas: {}, acoes: a });
    expect(r.ok).toBe(true);
    expect(a.salvarEstudo).toHaveBeenCalledTimes(2);
    expect(a.enviarImagem).toHaveBeenCalledTimes(6); // as 3 foram enviadas de novo
  });

  it("imagem_nao_encontrada que se repete NÃO entra em laço: devolve o erro", async () => {
    const { estado, locais } = estadoComDuasFotosECapa();
    const a = acoes({ salvar: async () => ({ ok: false, erro: "Uma imagem expirou.", codigo: "imagem_nao_encontrada" }) });
    const r = await salvarComImagens({ estado, escopo: "geral", id: undefined, locais, enviadas: {}, acoes: a });
    expect(r.ok).toBe(false);
    expect(a.salvarEstudo).toHaveBeenCalledTimes(2);
  });

  it("falha de rede (a ação lança) vira 'Sem conexão…', sem salvar e sem perder o que já subiu", async () => {
    const { estado, locais } = estadoComDuasFotosECapa();
    const a = acoes();
    a.enviarImagem.mockImplementationOnce(async () => ({ ok: true, id: "servidor-1" }));
    a.enviarImagem.mockImplementationOnce(async () => {
      throw new TypeError("Failed to fetch");
    });
    const r = await salvarComImagens({ estado, escopo: "geral", id: undefined, locais, enviadas: {}, acoes: a });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.erro).toBe(MENSAGEM_SEM_CONEXAO);
    expect(r.enviadas).toEqual({ "local-capa": "servidor-1" });
    expect(a.salvarEstudo).not.toHaveBeenCalled();
  });

  it("falha de rede ao SALVAR também vira 'Sem conexão…' e mantém as imagens já enviadas", async () => {
    const { estado, locais } = estadoComDuasFotosECapa();
    const a = acoes({
      salvar: async () => {
        throw new TypeError("Failed to fetch");
      },
    });
    const r = await salvarComImagens({ estado, escopo: "geral", id: undefined, locais, enviadas: {}, acoes: a });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.erro).toBe(MENSAGEM_SEM_CONEXAO);
    expect(Object.keys(r.enviadas)).toHaveLength(3);
  });

  it("erro de validação do conteúdo volta com o campo e o bloco, e as imagens enviadas ficam guardadas", async () => {
    const { estado, locais } = estadoComDuasFotosECapa();
    const a = acoes({ salvar: async () => ({ ok: false, erro: "Bloco 2 (fotos): ...", bloco: 2 }) });
    const r = await salvarComImagens({ estado, escopo: "geral", id: undefined, locais, enviadas: {}, acoes: a });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.bloco).toBe(2);
    expect(Object.keys(r.enviadas)).toHaveLength(3);
  });

  it("sem imagens novas só salva (nada a enviar) e passa o id da edição", async () => {
    n = 0;
    let e = adicionarBloco(estadoInicial({ titulo: "T", resumo: "R" }), "texto", proximoId);
    e = editarTexto(e, ID_BLOCO[0], "Só texto");
    const a = acoes();
    const r = await salvarComImagens({ estado: e, escopo: undefined, id: "estudo-9", locais: {}, enviadas: {}, acoes: a });
    expect(r.ok).toBe(true);
    expect(a.enviarImagem).not.toHaveBeenCalled();
    expect((a.salvarEstudo.mock.calls[0][0] as { id?: string }).id).toBe("estudo-9");
  });

  it("imagem já salva no estudo (sem local) segue com o id que tem", async () => {
    n = 0;
    let e = adicionarBloco(estadoInicial({ titulo: "T", resumo: "R" }), "fotos", proximoId);
    e = adicionarFotos(e, ID_BLOCO[0], [{ imagemId: "ja-gravada", descricao: "Foto", legenda: "", previaUrl: null }]);
    const a = acoes();
    await salvarComImagens({ estado: e, escopo: undefined, id: "estudo-9", locais: {}, enviadas: {}, acoes: a });
    const entrada = a.salvarEstudo.mock.calls[0][0] as { blocos: { fotos: { imagemId: string }[] }[] };
    expect(entrada.blocos[0].fotos[0].imagemId).toBe("ja-gravada");
    expect(a.enviarImagem).not.toHaveBeenCalled();
  });
});

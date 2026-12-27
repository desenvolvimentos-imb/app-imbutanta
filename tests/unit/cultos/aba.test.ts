import { describe, expect, it } from "vitest";
import { itensDoCulto, juntar, resumoDoCulto, type CultoDoMinisterio } from "@/lib/cultos/aba";
import { linhasDosLembretes } from "@/lib/cultos/lembretes";
import { temFuncaoNoCulto } from "@/lib/ministerios/organizacao";
import { enderecoDeVolta } from "@/lib/navegacao/volta";
import { comAberto, lerAbertos } from "@/lib/novidade";

const M = "00000000-0000-4000-8000-000000000001";
const C = "00000000-0000-4000-8000-0000000000c1";
const base: CultoDoMinisterio = {
  ocorrencia_id: C, titulo: "Culto", data: "2027-01-03", hora_inicio: "19:00:00", cancelado: false, pode_ver: true, nao_serve: false,
  escala: null, folha: null, musicas: null,
};
const folha = { edito: true, momentos: 0, pregador: null, tema: null, equipes: [], outras_equipes: 0 };
const escala = { id: "e1", situacao: "publicada" as const, pessoas: 3, vagas_abertas: 0, sem_resposta: 0 };
const lider = { ministerioId: M, serve: true, gere: true };
const equipe = { ...lider, gere: false };

describe("itens do culto na aba do ministério", () => {
  it("quem monta a ordem vê ordem, pregação e a própria escala; o resumo diz o que falta", () => {
    const itens = itensDoCulto({ ...base, folha }, lider);
    expect(itens.map((i) => i.id)).toEqual(["ordem", "pregacao", "escala"]);
    expect(resumoDoCulto(itens)).toEqual({ texto: "Falta: ordem, pregação e escala", tom: "atencao" });
    expect(itens[0].href).toBe(`/cultos/${C}/montar?de=${M}`);
    expect(itens[2].href).toBe(`/ministerios/${M}/escalas/nova?culto=${C}`);
  });
  it("quem não edita vê a situação, sem ação", () => {
    const itens = itensDoCulto({ ...base, folha: { ...folha, edito: false }, musicas: { edito: false, quantas: 0, ministros: ["Ana", "Bia"] } }, equipe);
    expect(itens.filter((i) => i.href !== null)).toEqual([]);
    expect(itens.find((i) => i.id === "musicas")?.apoio).toBe("Quem escolhe: Ana e Bia");
    expect(itens.find((i) => i.id === "escala")?.situacao.texto).toBe("Ainda não publicada");
  });
  it("sem a escala publicada, a equipe não lê que está tudo pronto", () => {
    expect(resumoDoCulto(itensDoCulto(base, equipe))).toEqual({ texto: "Escala: ainda não publicada", tom: "discreta" });
    expect(resumoDoCulto(itensDoCulto({ ...base, escala }, equipe))).toEqual({ texto: "Tudo pronto", tom: "sucesso" });
  });
  it("a escala do líder: rascunho, vaga aberta, sem resposta e completa", () => {
    const texto = (e: Partial<typeof escala> | { situacao: "rascunho" }) => itensDoCulto({ ...base, escala: { ...escala, ...e } }, lider)[0].situacao.texto;
    expect([texto({ situacao: "rascunho" }), texto({ vagas_abertas: 1 }), texto({ sem_resposta: 2 }), texto({})]).toEqual(["Falta publicar", "1 vaga aberta", "2 sem resposta", "Completa"]);
  });
  it("culto sem horário não oferece criar a escala", () => {
    expect(itensDoCulto({ ...base, hora_inicio: null }, lider)[0]).toMatchObject({ href: null, falta: "escala" });
  });
  it("cancelado não tem pendência; a escala que existir fica ao alcance", () => {
    expect(itensDoCulto({ ...base, cancelado: true, folha }, lider)).toEqual([]);
    const itens = itensDoCulto({ ...base, cancelado: true, escala }, lider);
    expect(itens.map((i) => i.id)).toEqual(["escala"]);
    expect(resumoDoCulto(itens, true)).toBeNull();
  });
  it("as pendências de outras equipes aparecem, sem entrar no que falta a este ministério", () => {
    const itens = itensDoCulto({ ...base, escala, folha: { ...folha, momentos: 5, pregador: "Rev. Teste", outras_equipes: 2, equipes: [{ nome: "Som", sem_escala: true, vagas_vazias: 0 }] } }, lider);
    expect(itens.find((i) => i.id === "equipes")).toMatchObject({ apoio: "Som: sem escala", situacao: { texto: "1 pendente" } });
    expect(resumoDoCulto(itens)).toEqual({ texto: "Outras equipes: 1 pendente", tom: "discreta" });
  });
  it("junta com vírgulas e 'e'", () => expect([juntar([]), juntar(["a"]), juntar(["a", "b", "c"])]).toEqual(["", "a", "a, b e c"]));
});

describe("lembretes do Início", () => {
  const l = { ocorrencia_id: C, data: "2027-01-03", ordem_ministerio: M, musicas_ministerio: null, sem_ordem: true, sem_pregador: true, sem_musicas: true };
  it("ordem e pregação viram uma linha; sem ministério com a função, leva ao culto", () => {
    expect(linhasDosLembretes([l]).map((x) => [x.texto, x.href])).toEqual([
      ["Montar a ordem e a pregação do culto de 3 de janeiro", `/ministerios/${M}?culto=${C}#culto-${C}`],
      ["Escolher as músicas do culto de 3 de janeiro", `/cultos/${C}`],
    ]);
  });
  it("cada falta sozinha tem o seu texto", () => {
    expect(linhasDosLembretes([{ ...l, sem_pregador: false, sem_musicas: false }])[0].texto).toBe("Montar a ordem do culto de 3 de janeiro");
    expect(linhasDosLembretes([{ ...l, sem_ordem: false, sem_musicas: false }])[0].texto).toBe("Definir quem prega no culto de 3 de janeiro");
  });
});

describe("voltar para o ministério", () => {
  it("leva ao ministério, no culto em que a pessoa estava", () => {
    expect(enderecoDeVolta(M, `/cultos/${C}/montar`)).toBe(`/ministerios/${M}?culto=${C}#culto-${C}`);
    expect(enderecoDeVolta(M, "/musicas")).toBe(`/ministerios/${M}`);
  });
  it("só aceita um id: nunca um endereço", () => {
    for (const de of [null, undefined, "", "https://exemplo.teste", "//exemplo.teste", `${M}/../x`, [M]]) expect(enderecoDeVolta(de, "/musicas")).toBeNull();
  });
});

describe("funções do ministério", () => {
  const nada = { ativo: true, serve_no_culto: false, organiza_culto: false, cuida_das_musicas: false };
  it("basta uma função, com o ministério ativo", () => {
    expect(temFuncaoNoCulto(nada)).toBe(false);
    expect(temFuncaoNoCulto({ ...nada, cuida_das_musicas: true })).toBe(true);
    expect(temFuncaoNoCulto({ ...nada, serve_no_culto: true, ativo: false })).toBe(false);
  });
});

describe("selo Novo: o que já foi aberto neste aparelho", () => {
  it("guarda o item e esquece os antigos", () => {
    const dia = 86_400_000;
    expect(comAberto({ velho: 0, recente: 5 * dia }, "agora", 9 * dia)).toEqual({ recente: 5 * dia, agora: 9 * dia });
  });
  it("conteúdo estranho vale como nada aberto", () => {
    for (const g of [null, "", "x", "[]", "null", '{"a":"b"}']) expect(lerAbertos(g)).toEqual({});
  });
});

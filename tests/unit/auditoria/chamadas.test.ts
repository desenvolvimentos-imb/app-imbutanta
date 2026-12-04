// Auditoria (009): contagem das chamadas que o servidor faz ao Supabase por tela. O número de chamadas
// em fila (profundidade sequencial) NÃO depende da velocidade da máquina, por isso é a prova mais
// confiável de "lentidão do código" × "lentidão do plano gratuito". Todos os dados são fictícios.
import { describe, expect, it } from "vitest";
import {
  classificar,
  lerRegistro,
  naJanela,
  profundidadeSequencial,
  repetidas,
  resumirChamadas,
  type Chamada,
} from "../../../scripts/auditoria/lib/chamadas";

const chamada = (inicio: number, fim: number, caminho = "/rest/v1/perfis?select=*", metodo = "GET"): Chamada => ({
  metodo,
  caminho,
  inicio,
  fim,
});

describe("classificar pelo caminho", () => {
  it.each([
    ["/auth/v1/user", "auth"],
    ["/auth/v1/token?grant_type=refresh_token", "auth"],
    ["/rest/v1/perfis?select=*", "tabelas"],
    ["/rest/v1/escalas?id=eq.1", "tabelas"],
    ["/rest/v1/rpc/listar_informativos_publicos", "funcoes"],
    ["/storage/v1/object/public/imagens/a.png", "outras"],
  ])("%s → %s", (caminho, esperado) => {
    expect(classificar(caminho)).toBe(esperado);
  });
});

describe("profundidadeSequencial", () => {
  it("sem chamadas é zero", () => {
    expect(profundidadeSequencial([])).toBe(0);
  });

  it("três chamadas em fila valem 3 (cada uma espera a anterior)", () => {
    expect(profundidadeSequencial([chamada(0, 10), chamada(10, 20), chamada(25, 30)])).toBe(3);
  });

  it("duas chamadas sobrepostas valem 1 (foram em paralelo)", () => {
    expect(profundidadeSequencial([chamada(0, 10), chamada(2, 12)])).toBe(1);
  });

  it("mistas: a maior cadeia sem sobreposição define a profundidade", () => {
    const lista = [
      chamada(0, 10), // A
      chamada(5, 25), // D: paralela a A e B
      chamada(10, 20), // B: começa quando A termina
      chamada(20, 30), // C: começa quando B termina
    ];
    expect(profundidadeSequencial(lista)).toBe(3); // A → B → C
  });

  it("não depende da ordem em que as chamadas chegam", () => {
    const lista = [chamada(20, 30), chamada(0, 10), chamada(10, 20)];
    expect(profundidadeSequencial(lista)).toBe(3);
  });

  it("não altera a lista recebida", () => {
    const lista = [chamada(20, 30), chamada(0, 10)];
    profundidadeSequencial(lista);
    expect(lista[0].inicio).toBe(20);
  });
});

describe("repetidas", () => {
  it("conta as chamadas redundantes: mesmo método, caminho e consulta mais de uma vez", () => {
    const lista = [
      chamada(0, 1, "/rest/v1/perfis?select=*"),
      chamada(2, 3, "/rest/v1/perfis?select=*"),
      chamada(4, 5, "/rest/v1/perfis?select=*"), // 3 iguais = 2 redundantes
      chamada(6, 7, "/auth/v1/user"), // única
    ];
    expect(repetidas(lista)).toBe(2);
  });

  it("consulta diferente ou método diferente não é repetição", () => {
    const lista = [
      chamada(0, 1, "/rest/v1/perfis?select=id"),
      chamada(2, 3, "/rest/v1/perfis?select=nome"),
      chamada(4, 5, "/rest/v1/perfis?select=id", "POST"),
    ];
    expect(repetidas(lista)).toBe(0);
  });
});

describe("resumirChamadas", () => {
  it("separa em auth, tabelas e funções e traz a profundidade e as repetidas", () => {
    const lista = [
      chamada(0, 10, "/auth/v1/user"),
      chamada(10, 20, "/rest/v1/perfis?select=*"),
      chamada(20, 30, "/rest/v1/perfis?select=*"),
      chamada(30, 40, "/rest/v1/rpc/minha_funcao", "POST"),
      chamada(40, 41, "/storage/v1/object/x"),
    ];
    expect(resumirChamadas(lista)).toEqual({
      total: 5,
      auth: 1,
      tabelas: 2,
      funcoes: 1,
      sequenciais: 5,
      repetidas: 1,
    });
  });
});

describe("naJanela", () => {
  it("fica só com as chamadas que começaram dentro da janela de uma requisição de página", () => {
    const lista = [chamada(0, 5), chamada(100, 110), chamada(190, 200), chamada(300, 310)];
    expect(naJanela(lista, { inicio: 100, fim: 200 }).map((c) => c.inicio)).toEqual([100, 190]);
  });
});

describe("lerRegistro: o registro nunca carrega corpo, cabeçalhos nem token", () => {
  it("guarda só método, caminho, início e fim", () => {
    const linha = JSON.stringify({
      metodo: "get",
      caminho: "/rest/v1/perfis?select=*",
      inicio: 1,
      fim: 2,
      headers: { authorization: "Bearer segredo", apikey: "segredo" },
      body: "{\"email\":\"alguem@teste.local\"}",
      cookie: "sb=segredo",
    });
    const registro = lerRegistro(linha);
    expect(registro).toEqual({ metodo: "GET", caminho: "/rest/v1/perfis?select=*", inicio: 1, fim: 2 });
    expect(Object.keys(registro ?? {}).sort()).toEqual(["caminho", "fim", "inicio", "metodo"]);
  });

  it("remove da consulta qualquer parâmetro que pareça credencial", () => {
    const linha = JSON.stringify({ metodo: "GET", caminho: "/rest/v1/perfis?select=*&apikey=segredo&access_token=outro", inicio: 1, fim: 2 });
    expect(lerRegistro(linha)?.caminho).toBe("/rest/v1/perfis?select=*");
  });

  it("descarta linha quebrada ou incompleta em vez de inventar uma chamada", () => {
    expect(lerRegistro("{não é json")).toBeNull();
    expect(lerRegistro(JSON.stringify({ metodo: "GET", caminho: "/x" }))).toBeNull();
    expect(lerRegistro(JSON.stringify({ metodo: "GET", caminho: "/x", inicio: "a", fim: 2 }))).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { temErros, validarEvento, type CamposDoEvento } from "@/lib/agenda/validacao";

const ok: CamposDoEvento = {
  titulo: "Culto de domingo", tipo: "culto", data: "2026-12-20", horaInicio: "19:00", horaFim: "20:30", diaInteiro: false,
  local: "Templo", link: "", descricao: "", repeticao: "nao_repete", repeteAte: "",
};

describe("validarEvento", () => {
  it("aceita um evento correto", () => expect(temErros(validarEvento(ok))).toBe(false));
  it("título só de espaços ou grande demais", () => {
    expect(validarEvento({ ...ok, titulo: "   " }).titulo).toBeTruthy();
    expect(validarEvento({ ...ok, titulo: "a".repeat(81) }).titulo).toBeTruthy();
    expect(validarEvento({ ...ok, titulo: "a".repeat(80) }).titulo).toBeUndefined();
  });
  it("data inexistente", () => expect(validarEvento({ ...ok, data: "2026-02-30" }).data).toBeTruthy());
  it("fim igual ao início é recusado; fim menor vale como dia seguinte", () => {
    expect(validarEvento({ ...ok, horaFim: "19:00" }).horario).toBeTruthy();
    expect(validarEvento({ ...ok, horaInicio: "22:00", horaFim: "01:00" }).horario).toBeUndefined();
  });
  it("dia inteiro dispensa horário", () => expect(validarEvento({ ...ok, diaInteiro: true, horaInicio: "", horaFim: "" }).horario).toBeUndefined());
  it("sem horário de início e sem dia inteiro", () => expect(validarEvento({ ...ok, horaInicio: "" }).horario).toBeTruthy());
  it("link precisa ser https; local e descrição têm limite", () => {
    expect(validarEvento({ ...ok, link: "http://x.com" }).link).toBeTruthy();
    expect(validarEvento({ ...ok, link: "https://x.com" }).link).toBeUndefined();
    expect(validarEvento({ ...ok, local: "a".repeat(121) }).local).toBeTruthy();
    expect(validarEvento({ ...ok, descricao: "a".repeat(2001) }).descricao).toBeTruthy();
  });
  it("repetição exige data final, no máximo um ano", () => {
    expect(validarEvento({ ...ok, repeticao: "semanal" }).repeteAte).toBeTruthy();
    expect(validarEvento({ ...ok, repeticao: "semanal", repeteAte: "2027-12-20" }).repeteAte).toBeUndefined();
    expect(validarEvento({ ...ok, repeticao: "semanal", repeteAte: "2027-12-21" }).repeteAte).toMatch(/um ano/);
    expect(validarEvento({ ...ok, repeticao: "semanal", repeteAte: "2026-12-19" }).repeteAte).toBeTruthy();
  });
});

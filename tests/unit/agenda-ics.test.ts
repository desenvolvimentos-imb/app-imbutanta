import { describe, expect, it } from "vitest";
import { dobrarLinha, escaparTexto, montarIcs } from "@/lib/agenda/ics";
import type { Ocorrencia } from "@/lib/agenda/tipos";

const base: Ocorrencia = {
  ocorrencia_id: "11111111-1111-1111-1111-111111111111", evento_id: "e", titulo: "Culto, de domingo", tipo: "culto", ministerio_id: null, ministerio_nome: null,
  local: "Templo; sala 1", link: null, descricao: "Linha 1\nLinha 2", data: "2026-12-20", hora_inicio: "19:00:00", hora_fim: "20:30:00", dia_inteiro: false,
  cancelada: false, repeticao: "nao_repete", repete_ate: null, so_lideranca: false, permite_reacoes: true, pede_presenca: false, editado_em: null, versao: 1,
};
const agora = new Date("2026-12-10T12:00:00Z");

describe("montarIcs", () => {
  it("usa o fuso de Brasília e escapa o texto", () => {
    const ics = montarIcs(base, agora);
    expect(ics).toContain("DTSTART;TZID=America/Sao_Paulo:20261220T190000");
    expect(ics).toContain("DTEND;TZID=America/Sao_Paulo:20261220T203000");
    expect(ics).toContain("SUMMARY:Culto\\, de domingo");
    expect(ics).toContain("LOCATION:Templo\; sala 1");
    expect(ics).toContain("DESCRIPTION:Linha 1\\nLinha 2");
    expect(ics).toContain("UID:11111111-1111-1111-1111-111111111111@imbutanta");
    expect(ics).toContain("DTSTAMP:20261210T120000Z");
  });
  it("não é assinatura: sem METHOD nem feed", () => {
    const ics = montarIcs(base, agora);
    expect(ics).not.toMatch(/METHOD|X-WR-CALNAME|URL:/);
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
  it("evento que cruza a meia-noite termina no dia seguinte", () => {
    const ics = montarIcs({ ...base, hora_inicio: "22:00", hora_fim: "01:00" }, agora);
    expect(ics).toContain("DTEND;TZID=America/Sao_Paulo:20261221T010000");
  });
  it("dia inteiro usa VALUE=DATE", () => {
    const ics = montarIcs({ ...base, dia_inteiro: true, hora_inicio: null, hora_fim: null }, agora);
    expect(ics).toContain("DTSTART;VALUE=DATE:20261220");
    expect(ics).toContain("DTEND;VALUE=DATE:20261221");
  });
  it("cancelado leva STATUS:CANCELLED", () => expect(montarIcs({ ...base, cancelada: true }, agora)).toContain("STATUS:CANCELLED"));
  it("nenhuma linha passa de 75 bytes", () => {
    const ics = montarIcs({ ...base, titulo: "ç".repeat(120), descricao: "x".repeat(400) }, agora);
    for (const l of ics.split("\r\n")) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
  });
});

describe("auxiliares", () => {
  it("escaparTexto", () => expect(escaparTexto("a\\b;c,d\ne")).toBe("a\\\\b\;c\\,d\\ne"));
  it("dobrarLinha mantém o texto ao desdobrar", () => {
    const l = "SUMMARY:" + "ã".repeat(100);
    expect(dobrarLinha(l).replace(/\r\n /g, "")).toBe(l);
  });
});

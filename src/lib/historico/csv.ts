// Planilha (CSV) do histórico (029, RF-016): só para administradores. UTF-8 com BOM e ";" para abrir direto no Excel em português. Os valores sensíveis nunca
// chegam aqui (o banco já os guardou como "alterou"). Células que começam com = + - @ ganham apóstrofo (planilhas as tratariam como fórmula).
import { fraseDaAtividade, nomeDoAutor, dataEHoraDeBrasilia } from "./frase";
import { rotuloDaAcao, rotuloDaArea } from "./rotulos";
import type { LinhaDoHistorico, Mudanca } from "./tipos";

const BOM = "﻿";

export function celula(valor: string | number | null | undefined): string {
  let texto = valor === null || valor === undefined ? "" : String(valor);
  if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  return /[;"\n\r]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

function textoDaMudanca(m: Mudanca): string {
  if (m.oculto) return `${m.campo}: alterou`;
  if (m.texto) return `${m.campo}: alterou o texto`;
  const v = (x: unknown) => (x === null || x === undefined || x === "" ? "(vazio)" : String(x));
  return `${m.campo}: ${v(m.antes)} → ${v(m.depois)}`;
}

export function montarCsvDoHistorico(linhas: LinhaDoHistorico[]): string {
  const saida: string[][] = [["Data e hora (Brasília)", "Autor", "Papel", "Área", "Ação", "Ministério", "Descrição", "Mudanças"].map((c) => celula(c)) as string[]];
  for (const l of linhas) {
    saida.push(
      [
        dataEHoraDeBrasilia(l.criado_em),
        nomeDoAutor(l),
        l.autor_papel ?? "",
        rotuloDaArea(l.area),
        rotuloDaAcao(l.acao),
        l.ministerio_nome ?? "",
        fraseDaAtividade(l),
        (l.mudancas ?? []).map(textoDaMudanca).join(" | "),
      ].map(celula),
    );
  }
  return BOM + saida.map((l) => l.join(";")).join("\r\n") + "\r\n";
}

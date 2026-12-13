// Arquivo estruturado (JSON, UTF-8): os MESMOS dados da tela, com chaves em português, para levar a outro serviço (contracts/arquivos-da-copia.md §2).
// Datas em ISO 8601 como vêm do banco; telefone no padrão internacional (E.164); listas vazias em vez de chave ausente; nenhum id interno.
import { ALERTA_CUIDADO } from "./arquivo-leitura";
import type { Campo, Documento } from "./tipos";

export const FORMATO_VERSAO = 1;

const objeto = (campos: Campo[]) => Object.fromEntries(campos.map((c) => [c.chave, c.bruto]));

export function gerarArquivoEstruturado(doc: Documento, geradoEmIso: string): string {
  const secoes = Object.fromEntries(
    doc.secoes.map((s) => {
      // Seção de um só registro (a conta) vira um objeto; as demais, um objeto com uma lista por bloco.
      const dados =
        s.blocos.length === 1 && s.blocos[0].tipo === "registro"
          ? objeto(s.blocos[0].itens[0] ?? [])
          : Object.fromEntries(s.blocos.map((b) => [b.chave, b.itens.map(objeto)]));
      return [s.id, { titulo: s.titulo, para_que_serve: s.paraQueServe, como_corrigir_ou_apagar: s.comoCorrigirOuApagar, dados }];
    }),
  );
  return JSON.stringify({ formato_versao: FORMATO_VERSAO, gerado_em: geradoEmIso, alerta: ALERTA_CUIDADO, secoes }, null, 2) + "\n";
}

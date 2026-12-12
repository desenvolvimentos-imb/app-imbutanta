// Modo 1 da execução local (research.md, decisão 9): lê um arquivo de dados em dados-locais/ (ou o
// exemplo FICTÍCIO versionado), roda o motor EM MEMÓRIA (sem banco, sem rede) e escreve o resultado
// em dados-locais/saida/. No terminal só vão contagens e o caminho das saídas.
//   npm run louvor:local -- dados-locais/2026-11.json
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gerar } from "../../src/lib/louvor/gerar";
import { validarPedido } from "../../src/lib/louvor/pedido";
import { ErroArquivoLocal, arquivoParaRetrato, lerArquivoLocal } from "./arquivo-para-retrato";
import { ErroDestino, caminhoDeSaida, validarCaminhoEntrada } from "./destino-local";
import { conferenciaEmMarkdown, escalasEmMarkdown, limitacoesEmMarkdown, relatorioEmMarkdown } from "./saidas";

function principal() {
  const argumento = process.argv[2];
  if (!argumento) {
    console.error("Informe o arquivo: npm run louvor:local -- dados-locais/2026-11.json");
    process.exit(1);
  }
  const raiz = process.cwd();
  const entrada = validarCaminhoEntrada(argumento, raiz);
  const { dados, pedido } = arquivoParaRetrato(lerArquivoLocal(JSON.parse(readFileSync(entrada, "utf8"))));

  const validacao = validarPedido(dados, pedido);
  if (validacao.erros.length > 0) {
    console.error("O pedido tem erros e não foi gerado:");
    for (const e of validacao.erros) console.error(`- ${e.mensagem}`);
    process.exit(1);
  }

  const resultado = gerar(dados, pedido);
  mkdirSync(path.join(raiz, "dados-locais", "saida"), { recursive: true });
  writeFileSync(caminhoDeSaida(raiz, "escalas.md"), escalasEmMarkdown(dados, resultado));
  writeFileSync(caminhoDeSaida(raiz, "limitacoes.md"), limitacoesEmMarkdown(dados, resultado));
  writeFileSync(caminhoDeSaida(raiz, "relatorio.md"), relatorioEmMarkdown(dados, pedido.datas, resultado));
  writeFileSync(caminhoDeSaida(raiz, "conferencia.md"), conferenciaEmMarkdown(dados, pedido.datas, resultado));
  writeFileSync(caminhoDeSaida(raiz, "resultado.json"), JSON.stringify({ pedido, alertas: validacao.alertas, resultado }, null, 2));

  console.log(`Geração concluída (${dados.pessoas.length} pessoas, ${resultado.escalas.length} escalas).`);
  console.log(`Vagas em aberto: ${resultado.resumo.vagasEmAberto}. Limitações: ${resultado.resumo.limitacoes}.`);
  console.log(`Avisos do pedido: ${validacao.alertas.length === 0 ? "nenhum" : validacao.alertas.map((a) => a.codigo).join(", ")}.`);
  console.log("Saídas em dados-locais/saida/ (escalas.md, limitacoes.md, relatorio.md, conferencia.md, resultado.json).");
}

try {
  principal();
} catch (e) {
  if (e instanceof ErroArquivoLocal || e instanceof ErroDestino) {
    console.error(e.message);
    process.exit(1);
  }
  throw e;
}

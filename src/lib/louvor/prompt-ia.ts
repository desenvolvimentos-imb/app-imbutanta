// PROMPT para a IA externa (006, contracts/arquivo-regras.md §6): texto em português que o líder copia e leva a
// uma IA fora do app. Montado a partir do CATÁLOGO, então descreve exatamente os tipos que o app executa e nenhum
// outro; leva o arquivo de regras e as instruções. Não contém dados de pessoas.
import { arquivoEmTexto, type ArquivoDeRegras, NOME_DO_FORMATO, TAMANHO_MAXIMO_EM_BYTES, VERSAO_DO_FORMATO } from "./arquivo-regras";
import { MODELO_LOUVOR } from "./modelo-escala";
import { CATALOGO, type CampoDeRegra, type DescritorDeRegra } from "./tipos-regra";

/** O espaço onde o líder escreve o que quer mudar. */
export const MARCADOR_DO_PEDIDO = ">>> ESCREVA AQUI O QUE VOCÊ QUER MUDAR <<<";

const descricaoDoCampo = (c: CampoDeRegra): string => {
  switch (c.tipo) {
    case "inteiro": return `número inteiro de ${c.minimo} a ${c.maximo}`;
    case "sim_nao": return "true ou false";
    case "funcao": return "nome de uma função que existe no ministério";
    case "lista_de_vagas": return "lista de vagas da escala (veja a lista de vagas abaixo)";
    case "lista_de_opcoes": return `lista com valores entre: ${(c.opcoes ?? []).map((o) => `"${o.valor}" (${o.rotulo.toLowerCase()})`).join(", ")}`;
    case "ordem_de_termos": return 'lista que começa SEMPRE por "obrigatorias" e depois traz, cada um uma vez, "vagas_principais", "audio_minimo", "limite_e_equilibrio", "audio_segunda_vaga" e "afinidade_familiar", na ordem de prioridade';
  }
};

function secaoDoTipo(d: DescritorDeRegra): string {
  const campos = d.campos.map((c) => {
    const quando = c.visivelQuando ? ` (só tem efeito quando a classificação é ${c.visivelQuando.map((x) => (x === "obrigatoria" ? "obrigatoria" : "preferencia")).join(" ou ")}; nas outras, deixe o valor padrão)` : "";
    return `    - "${c.nome}": ${descricaoDoCampo(c)}. ${c.ajuda}${quando}`;
  });
  const fixos = Object.entries(d.fixos).map(([k, v]) => `    - "${k}": sempre ${JSON.stringify(v)} (não altere)`);
  const semEfeito = Object.keys(d.semEfeito ?? {}).map((k) => `    - "${k}": não muda a geração (mantenha o valor que está no arquivo)`);
  const exemplo = { codigo: d.prefixoDeCodigo, tipo: d.tipo, classificacao: d.classificacoesPermitidas[0], parametros: d.exemplo, ordem: 1, ativa: true, observacao: null };
  return [
    `### ${d.titulo}`,
    `- tipo: "${d.tipo}"${d.chave.includes("/") ? ` (identificado pelos parâmetros fixos abaixo)` : ""}`,
    `- O que faz: ${d.explicacao}`,
    `- Classificação permitida: ${d.classificacoesPermitidas.map((c) => `"${c}"`).join(" ou ")}`,
    `- ${d.foraDaTela ? "Não muda a geração por si só: mantenha esta regra exatamente como está no arquivo." : d.essencial ? `Regra ESSENCIAL: nunca a desative nem a remova. ${d.essencial.motivo}` : "Pode ser desativada (\"ativa\": false), nunca apagada."}`,
    `- ${d.admiteVarias ? "Pode haver várias regras deste tipo (uma por função)." : "Só pode existir UMA regra ativa deste tipo."}`,
    ...(campos.length + fixos.length + semEfeito.length > 0 ? ["- Parâmetros:", ...fixos, ...campos, ...semEfeito] : ["- Parâmetros: nenhum para ajustar."]),
    "- Exemplo:",
    "```json",
    JSON.stringify(exemplo, null, 2),
    "```",
  ].join("\n");
}

/** O prompt completo. `funcoes` (opcional) são os nomes das funções cadastradas no ministério (nomes de funções, nunca de pessoas). */
export function montarPrompt(arquivo: ArquivoDeRegras, funcoes: string[] = []): string {
  const vagas = MODELO_LOUVOR.map((v) => v.rotulo).join(", ");
  return [
    "# Ajuste das regras de escala de um ministério de louvor",
    "",
    "## Contexto",
    "Um aplicativo monta as escalas do ministério de louvor de uma igreja a partir de regras (por exemplo: quantas vezes por mês cada pessoa pode ser escalada, quantas mulheres e quantos homens formam o grupo vocal). As regras estão num arquivo JSON, abaixo. Você vai ajudar a alterar esse arquivo conforme o pedido que está no final. O aplicativo não conversa com você: a pessoa vai copiar a sua resposta e colá-la nele, que a conferirá.",
    "",
    "## O que você deve fazer",
    "- Altere **apenas** o que eu pedir no final. Não mude nada além disso.",
    "- **Mantenha os códigos** (\"codigo\") das regras que já existem.",
    "- **Não invente tipos** de regra nem campos: use só os tipos e campos descritos abaixo. Se o pedido exigir algo que não existe, diga qual parte não é possível em vez de inventar.",
    "- **Não inclua nomes** nem dados de pessoas (sexo, famílias, dependências, restrições). As regras não falam de pessoas.",
    "- **Não desative nem remova** as regras marcadas como ESSENCIAIS. Regras nunca são apagadas: para \"remover\" uma regra, use \"ativa\": false.",
    "- Devolva o **arquivo completo** (todas as regras, mesmo as que não mudaram), **apenas o JSON**, sem explicações, dentro de um bloco de código.",
    "",
    "## Formato do arquivo",
    `- \`"formato"\`: sempre \`"${NOME_DO_FORMATO}"\`; \`"versao_formato"\`: sempre ${VERSAO_DO_FORMATO}; \`"regras"\`: a lista de regras (no máximo 60; o arquivo todo tem no máximo ${TAMANHO_MAXIMO_EM_BYTES / 1024} KB).`,
    "- Cada regra tem exatamente estes campos:",
    "  - `\"codigo\"`: identificador estável (letras minúsculas, números e sublinhado; único no arquivo). Regras novas precisam de um código novo.",
    "  - `\"tipo\"`: um dos tipos descritos abaixo.",
    "  - `\"classificacao\"`: `\"obrigatoria\"` (nunca é descumprida pela geração) ou `\"preferencia\"` (é buscada, mas pode ceder); cada tipo permite só algumas.",
    "  - `\"parametros\"`: os parâmetros do tipo (veja abaixo). Campo que não existe no tipo é recusado.",
    "  - `\"ordem\"`: número inteiro a partir de 1 (posição de exibição).",
    "  - `\"ativa\"`: `true` ou `false`.",
    "  - `\"observacao\"`: texto de até 500 caracteres explicando a regra, ou `null`. Nunca cite nomes de pessoas.",
    "",
    `Vagas das escalas (para os parâmetros que listam vagas): ${vagas}.`,
    funcoes.length > 0 ? `Funções cadastradas no ministério (para os parâmetros que citam uma função): ${funcoes.join(", ")}.` : "",
    "",
    "## Tipos de regra aceitos",
    CATALOGO.map(secaoDoTipo).join("\n\n"),
    "",
    "## Arquivo atual",
    "```json",
    arquivoEmTexto(arquivo).trimEnd(),
    "```",
    "",
    "## Meu pedido",
    MARCADOR_DO_PEDIDO,
    "",
  ].filter((linha, i, todas) => !(linha === "" && todas[i - 1] === "")).join("\n");
}

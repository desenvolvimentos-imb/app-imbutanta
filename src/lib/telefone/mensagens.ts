// Mensagens de telefone recusado, em português, sempre com o exemplo do formato (contracts/telefone.md §3). Puro (sem a biblioteca).
export type MotivoTelefone = "vazio" | "formato" | "tamanho" | "ddd" | "fixo" | "repetido" | "pais" | "codigo_local" | "numero";

export const EXEMPLO_BR = "(11) 95673-2628";

type Contexto = { modo: "br" | "internacional"; paisNome?: string; exemplo?: string };

export function mensagemTelefone(motivo: MotivoTelefone, ctx: Contexto): string {
  const exemplo = ctx.modo === "br" ? EXEMPLO_BR : (ctx.exemplo ?? "");
  const comExemplo = exemplo ? ` Exemplo: ${exemplo}.` : "";
  switch (motivo) {
    case "vazio":
      return "Informe o seu telefone (WhatsApp). Ele é necessário para os líderes falarem com você sobre escalas.";
    case "formato":
      return `O telefone só pode ter números.${comExemplo}`;
    case "tamanho":
      return `Faltam ou sobram dígitos. Use o DDD e o número com 9 dígitos.${comExemplo}`;
    case "ddd":
      return `O DDD informado não existe. Confira os dois primeiros números.${comExemplo}`;
    case "repetido":
      return `Este número não parece verdadeiro (dígitos repetidos).${comExemplo}`;
    case "pais":
      return "Escolha o país do número na lista.";
    case "codigo_local":
      return `O código de área ou de operadora não existe nesse país. Confira o começo do número.${comExemplo}`;
    case "numero":
      return `O número não tem o tamanho ou o formato usado em ${ctx.paisNome ?? "esse país"}.${comExemplo}`;
    case "fixo":
      return ctx.modo === "br"
        ? `Este parece um telefone fixo. Informe o celular que você usa no WhatsApp, com o 9 na frente.${comExemplo}`
        : "Este número parece fixo. Informe o celular que você usa no WhatsApp.";
  }
}

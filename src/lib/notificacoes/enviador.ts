// Enviador real a partir do ambiente (VAPID). SÓ SERVIDOR. Devolve nulo quando as chaves não estão configuradas: a tela e a rota respondem com mensagem segura,
// sem derrubar nada, e a notificação continua no app (RF-039). Nenhuma chave é registrada no log.
import { criarEnviadorWebPush, type Enviador } from "./enviar";

/**
 * Só para os testes ponta a ponta (`NOTIFICACOES_ENVIADOR_DE_TESTE=1`, definido apenas pela configuração do Playwright): não usa a rede nem chaves, aceita só endereços fictícios
 * `https://push.teste.local/...` e responde 410 aos que terminam em `-sumiu`, como faz o serviço de entrega com um aparelho que não existe mais.
 */
function enviadorDeTeste(): Enviador {
  return async (aparelho) => {
    if (new URL(aparelho.endpoint).hostname !== "push.teste.local") throw new Error("endereco_nao_ficticio");
    return { status: aparelho.endpoint.endsWith("-sumiu") ? 410 : 201 };
  };
}

export function enviadorDoAmbiente(): Enviador | null {
  if (process.env.NOTIFICACOES_ENVIADOR_DE_TESTE === "1") return enviadorDeTeste();
  const chavePublica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const chavePrivada = process.env.VAPID_PRIVATE_KEY;
  const contato = process.env.VAPID_ASSUNTO || process.env.EMAIL_CONTATO;
  if (!chavePublica || !chavePrivada || !contato) return null;
  const assunto = contato.startsWith("mailto:") || contato.startsWith("https://") ? contato : `mailto:${contato}`;
  try {
    return criarEnviadorWebPush({ assunto, chavePublica, chavePrivada });
  } catch {
    console.error("[notificações] chaves de envio inválidas");
    return null;
  }
}

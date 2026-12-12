// Envio ao aparelho (feature 015, contracts/envio-aparelho.md). SÓ SERVIDOR. A notificação é GENÉRICA: o texto sai de `textoDoAparelho`, que só recebe o tipo,
// então título de conteúdo, nome de pessoa e nome de ministério não conseguem chegar à tela de bloqueio (RF-036). O enviador é INJETÁVEL: os testes usam um falso e a
// rota usa o real (`criarEnviadorWebPush`, com a biblioteca `web-push` e as chaves VAPID do ambiente).
import * as webpush from "web-push";
import { textoDoAparelho } from "./texto-aparelho";
import type { TipoNotificacao } from "./tipos";

export type Notificacao = { titulo: string; corpo: string; url: string; etiqueta: string };

/** Dados técnicos de um aparelho, lidos só pela rota de envio (nunca chegam a uma tela). */
export type Aparelho = { id: string; endpoint: string; chave_p256dh: string; chave_auth: string };

export type Enviador = (aparelho: Aparelho, carga: string) => Promise<{ status: number }>;

export type ResultadoDoEnvio = { enviados: number; remover: string[]; falhas: string[] };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Vida da notificação no serviço de entrega: 12 horas. */
export const TTL_SEGUNDOS = 12 * 60 * 60;

export function montarNotificacao(tipo: TipoNotificacao | "teste", notificacaoId: string | null): Notificacao {
  if (notificacaoId !== null && !UUID.test(notificacaoId)) throw new Error("notificacao_invalido");
  return {
    titulo: "IM Butantã",
    corpo: textoDoAparelho(tipo),
    url: notificacaoId ? `/notificacoes/${notificacaoId}` : "/conta/notificacoes",
    etiqueta: notificacaoId ?? "teste",
  };
}

/** Envia a mesma notificação a cada aparelho. 404 e 410 marcam o aparelho para remoção; os outros erros viram só um código (sem endereço, chave ou texto). */
export async function enviarParaAparelhos(aparelhos: Aparelho[], notificacao: Notificacao, enviador: Enviador): Promise<ResultadoDoEnvio> {
  const carga = JSON.stringify(notificacao);
  const resultado: ResultadoDoEnvio = { enviados: 0, remover: [], falhas: [] };
  for (const aparelho of aparelhos) {
    try {
      const { status } = await enviador(aparelho, carga);
      if (status === 404 || status === 410) resultado.remover.push(aparelho.id);
      else if (status >= 200 && status < 300) resultado.enviados += 1;
      else resultado.falhas.push(String(status));
    } catch (erro) {
      const codigo = (erro as { statusCode?: number })?.statusCode;
      if (codigo === 404 || codigo === 410) resultado.remover.push(aparelho.id);
      else resultado.falhas.push(typeof codigo === "number" ? String(codigo) : "erro");
    }
  }
  return resultado;
}

/** Enviador real: Web Push com chaves VAPID. Falha com mensagem clara se o ambiente não tem as chaves. */
export function criarEnviadorWebPush(config: { assunto: string; chavePublica: string; chavePrivada: string }): Enviador {
  webpush.setVapidDetails(config.assunto, config.chavePublica, config.chavePrivada);
  return async (aparelho, carga) => {
    const r = await webpush.sendNotification({ endpoint: aparelho.endpoint, keys: { p256dh: aparelho.chave_p256dh, auth: aparelho.chave_auth } }, carga, { TTL: TTL_SEGUNDOS });
    return { status: r.statusCode };
  };
}

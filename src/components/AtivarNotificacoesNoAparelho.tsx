"use client";
// "Notificações no aparelho" (feature 015, RF-029 a RF-034; contracts/rotas-e-telas.md): a explicação vem ANTES do pedido, o pedido de autorização do sistema só acontece ao
// toque em "Ativar notificações neste aparelho" (nunca ao abrir a tela), e nenhuma ação que não funcione é mostrada. A lista mostra nome, data e situação (nunca o endereço de envio).
import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { classesCartao } from "@/components/base/Cartao";
import { BotaoDeAcao } from "@/components/BotaoDeAcao";
import { classesBotao } from "@/components/estilos-botao";
import { MensagemAtencao, MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { ativarAparelho, enviarTeste, removerAparelho, sincronizarAparelho } from "@/app/(app)/conta/notificacoes/actions";
import { ambienteAtual, assinar, cancelarAssinatura, enderecoAtual, nomeDoAparelho, situacaoDoAparelho, type AmbienteDoAparelho, type SituacaoDoAparelho } from "@/lib/notificacoes/aparelho-cliente";
import type { AparelhoDaPessoa } from "@/lib/notificacoes/consultas";
import { MSG_FALHA, MSG_LIMITE_APARELHOS, MSG_TESTE_ENVIADO } from "@/lib/notificacoes/mensagens-erro";

const dataBr = (iso: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));

function Explicacao() {
  return (
    <p className="text-base text-tinta-suave">
      Vamos mostrar uma notificação curta na tela deste aparelho quando acontecer algo com você, como ser escalado(a) ou receber um pedido de troca. A notificação diz só o assunto, sem nomes nem
      títulos, e os detalhes ficam aqui no app. Você pode desligar quando quiser, em &quot;Remover&quot; ou nas configurações do aparelho.
    </p>
  );
}

function ComoLiberar() {
  return (
    <div className="flex flex-col gap-2 text-base text-tinta-suave">
      <p>As notificações estão bloqueadas neste aparelho. Para liberar:</p>
      <ul className="list-disc pl-6">
        <li>
          <strong>iPhone ou iPad:</strong> abra Ajustes, procure este app, toque em Notificações e ligue &quot;Permitir Notificações&quot;.
        </li>
        <li>
          <strong>Android:</strong> toque no cadeado ou no ícone ao lado do endereço, abra &quot;Permissões&quot; e permita &quot;Notificações&quot;.
        </li>
        <li>
          <strong>Computador:</strong> clique no cadeado ao lado do endereço, procure &quot;Notificações&quot; e escolha &quot;Permitir&quot;. Depois, volte a esta tela.
        </li>
      </ul>
    </div>
  );
}

export function AtivarNotificacoesNoAparelho({ aparelhos, chavePublica }: { aparelhos: AparelhoDaPessoa[]; chavePublica: string }) {
  const roteador = useRouter();
  const [ambiente, setAmbiente] = useState<AmbienteDoAparelho | null>(null);
  const [mensagem, setMensagem] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [ocupado, iniciar] = useTransition();
  // Qual botão iniciou a ação em andamento: só ele mostra o indicador; durante a ação nenhum aceita novo toque.
  const [qual, setQual] = useState<string | null>(null);

  // Lê o ambiente do navegador (e confere com o servidor, se este navegador já tem assinatura). Nunca pede autorização.
  const carregar = useCallback(async () => {
    let estado: AmbienteDoAparelho["estadoNoServidor"] = null;
    const base = await ambienteAtual(null);
    if (base.assinado && base.permissao) {
      const endereco = await enderecoAtual();
      estado = await sincronizarAparelho(endereco, base.permissao);
    }
    setAmbiente(estado === null ? base : { ...base, estadoNoServidor: estado });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- leitura única do ambiente do navegador, que só existe no cliente
    void carregar();
  }, [carregar]);

  const situacao: SituacaoDoAparelho | null = ambiente ? situacaoDoAparelho(ambiente) : null;
  const cheio = aparelhos.length >= 5;

  function ativar() {
    if (ocupado) return;
    setMensagem(null);
    setQual("ativar");
    iniciar(async () => {
      try {
        const permissao = await Notification.requestPermission();
        if (permissao !== "granted") {
          await carregar();
          return;
        }
        const assinatura = await assinar(chavePublica);
        const r = await ativarAparelho(assinatura.endpoint, assinatura.p256dh, assinatura.auth, nomeDoAparelho(navigator.userAgent));
        if (!r.ok) {
          setMensagem({ tipo: "erro", texto: r.erro });
          return;
        }
        await carregar();
        roteador.refresh();
      } catch {
        setMensagem({ tipo: "erro", texto: MSG_FALHA });
      }
    });
  }

  function remover(id: string) {
    if (ocupado) return;
    setMensagem(null);
    setQual(`remover:${id}`);
    iniciar(async () => {
      const r = await removerAparelho(id);
      if (!r.ok) {
        setMensagem({ tipo: "erro", texto: r.erro });
        return;
      }
      // Se era ESTE aparelho, o servidor já não o conhece: cancela também a assinatura local.
      try {
        const endereco = await enderecoAtual();
        if (endereco && (await sincronizarAparelho(endereco, Notification.permission)) === "inexistente") await cancelarAssinatura();
      } catch {
        /* sem assinatura local: nada a cancelar */
      }
      await carregar();
      roteador.refresh();
    });
  }

  function testar() {
    if (ocupado) return;
    setMensagem(null);
    setQual("testar");
    iniciar(async () => {
      const endereco = await enderecoAtual().catch(() => null);
      if (!endereco) {
        setMensagem({ tipo: "erro", texto: MSG_FALHA });
        return;
      }
      const r = await enviarTeste(endereco);
      setMensagem(r.ok ? { tipo: "ok", texto: MSG_TESTE_ENVIADO } : { tipo: "erro", texto: r.erro });
    });
  }

  return (
    <section aria-labelledby="titulo-aparelho" className={`${classesCartao()} flex flex-col gap-4`}>
      <h2 id="titulo-aparelho" className="text-[17px] leading-snug">
        Notificações no aparelho
      </h2>

      {situacao === null && <p className="text-base text-tinta-suave">Verificando este aparelho…</p>}

      {situacao === "sem_suporte" && (
        <p className="text-base text-tinta-suave">Este aparelho ou navegador não consegue receber notificações fora do app. Você continua vendo as notificações aqui no app.</p>
      )}

      {situacao === "ios_no_navegador" && (
        <div className="flex flex-col gap-2 text-base text-tinta-suave">
          <p>No iPhone e no iPad, as notificações na tela só funcionam com o app instalado na tela inicial. Depois de instalar, abra o app pelo ícone novo e volte a esta tela para ativar.</p>
          <Link href="/instalar" className={`${classesBotao("primario")} sm:!w-auto`}>
            Ver como instalar
          </Link>
        </div>
      )}

      {situacao === "pronto" && (
        <>
          <Explicacao />
          {cheio ? (
            <MensagemAtencao texto={MSG_LIMITE_APARELHOS} />
          ) : (
            <BotaoDeAcao onClick={ativar} ocupado={ocupado && qual === "ativar"} textoOcupado="Ativando...">
              Ativar notificações neste aparelho
            </BotaoDeAcao>
          )}
        </>
      )}

      {situacao === "negado" && <ComoLiberar />}

      {situacao === "desativado" && (
        <div className="flex flex-col gap-2">
          <p className="text-base font-semibold">Você desativou as notificações nas configurações deste aparelho.</p>
          <ComoLiberar />
        </div>
      )}

      {situacao === "ativo" && (
        <div className="flex flex-col gap-3">
          <p className="text-base font-semibold">Notificações ativadas neste aparelho.</p>
          <BotaoDeAcao variante="secundario" onClick={testar} ocupado={ocupado && qual === "testar"} textoOcupado="Enviando...">
            Enviar notificação de teste
          </BotaoDeAcao>
        </div>
      )}

      {mensagem && (mensagem.tipo === "erro" ? <MensagemErro texto={mensagem.texto} /> : <MensagemInfo texto={mensagem.texto} />)}

      <div className="flex flex-col gap-2">
        <h3 className="text-base font-bold">Seus aparelhos</h3>
        {aparelhos.length === 0 ? (
          <p className="text-base text-tinta-suave">Você ainda não ativou notificações em nenhum aparelho.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {aparelhos.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-controle border border-borda p-3">
                <div>
                  <p className="font-semibold">{a.nome}</p>
                  <p className="text-sm text-tinta-suave">
                    Ativado em {dataBr(a.ativado_em)} · {a.estado === "ativo" ? "Ativo" : "Desativado"}
                  </p>
                </div>
                <BotaoDeAcao variante="secundario" onClick={() => remover(a.id)} ocupado={ocupado && qual === `remover:${a.id}`} textoOcupado="Removendo..." aria-label={`Remover o aparelho ${a.nome}`} className="!w-auto">
                  Remover
                </BotaoDeAcao>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

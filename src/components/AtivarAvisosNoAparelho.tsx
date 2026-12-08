"use client";
// "Avisos no aparelho" (feature 015, RF-029 a RF-034; contracts/rotas-e-telas.md): a explicação vem ANTES do pedido, o pedido de autorização do sistema só acontece ao
// toque em "Ativar avisos neste aparelho" (nunca ao abrir a tela), e nenhuma ação que não funcione é mostrada. A lista mostra nome, data e situação (nunca o endereço de envio).
import { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ativarAparelho, enviarTeste, removerAparelho, sincronizarAparelho } from "@/app/(app)/conta/avisos/actions";
import { ambienteAtual, assinar, cancelarAssinatura, enderecoAtual, nomeDoAparelho, situacaoDoAparelho, type AmbienteDoAparelho, type SituacaoDoAparelho } from "@/lib/avisos/aparelho-cliente";
import type { AparelhoDaPessoa } from "@/lib/avisos/consultas";
import { MSG_FALHA, MSG_LIMITE_APARELHOS, MSG_TESTE_ENVIADO } from "@/lib/avisos/mensagens-erro";

const dataBr = (iso: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));
const botao =
  "min-h-11 rounded-lg px-4 py-2 text-lg font-semibold focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 disabled:opacity-60";

function Explicacao() {
  return (
    <p className="text-base text-slate-800">
      Vamos mostrar um aviso curto na tela deste aparelho quando acontecer algo com você, como ser escalado(a) ou receber um pedido de troca. O aviso diz só o assunto, sem nomes nem
      títulos, e os detalhes ficam aqui no app. Você pode desligar quando quiser, em &quot;Remover&quot; ou nas configurações do aparelho.
    </p>
  );
}

function ComoLiberar() {
  return (
    <div className="flex flex-col gap-2 text-base text-slate-800">
      <p>Os avisos estão bloqueados neste aparelho. Para liberar:</p>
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

export function AtivarAvisosNoAparelho({ aparelhos, chavePublica }: { aparelhos: AparelhoDaPessoa[]; chavePublica: string }) {
  const roteador = useRouter();
  const [ambiente, setAmbiente] = useState<AmbienteDoAparelho | null>(null);
  const [mensagem, setMensagem] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [ocupado, iniciar] = useTransition();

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
    setMensagem(null);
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
    setMensagem(null);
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
    setMensagem(null);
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
    <section aria-labelledby="titulo-aparelho" className="flex flex-col gap-4 rounded-lg border border-slate-400 p-4">
      <h2 id="titulo-aparelho" className="text-lg font-semibold">
        Avisos no aparelho
      </h2>

      {situacao === null && <p className="text-base text-slate-800">Verificando este aparelho…</p>}

      {situacao === "sem_suporte" && (
        <p className="text-base text-slate-800">Este aparelho ou navegador não consegue receber avisos fora do app. Você continua vendo os avisos aqui no app.</p>
      )}

      {situacao === "ios_no_navegador" && (
        <div className="flex flex-col gap-2 text-base text-slate-800">
          <p>No iPhone e no iPad, os avisos na tela só funcionam com o app instalado na tela inicial. Para instalar:</p>
          <ol className="list-decimal pl-6">
            <li>Toque no botão Compartilhar do navegador (um quadrado com uma seta para cima).</li>
            <li>Escolha &quot;Adicionar à Tela de Início&quot;.</li>
            <li>Abra o app pelo ícone novo e volte a esta tela para ativar.</li>
          </ol>
        </div>
      )}

      {situacao === "pronto" && (
        <>
          <Explicacao />
          {cheio ? (
            <p role="status" className="text-base font-semibold text-red-900">
              {MSG_LIMITE_APARELHOS}
            </p>
          ) : (
            <div>
              <button type="button" onClick={ativar} disabled={ocupado} className={`${botao} bg-blue-900 text-white`}>
                Ativar avisos neste aparelho
              </button>
            </div>
          )}
        </>
      )}

      {situacao === "negado" && <ComoLiberar />}

      {situacao === "desativado" && (
        <div className="flex flex-col gap-2">
          <p className="text-base font-semibold">Você desativou os avisos nas configurações deste aparelho.</p>
          <ComoLiberar />
        </div>
      )}

      {situacao === "ativo" && (
        <div className="flex flex-col gap-3">
          <p className="text-base font-semibold">Avisos ativados neste aparelho.</p>
          <div>
            <button type="button" onClick={testar} disabled={ocupado} className={`${botao} border border-blue-900 text-blue-900`}>
              Enviar aviso de teste
            </button>
          </div>
        </div>
      )}

      {mensagem && (
        <p role={mensagem.tipo === "erro" ? "alert" : "status"} className={mensagem.tipo === "erro" ? "text-base font-semibold text-red-900" : "text-base font-semibold text-green-900"}>
          {mensagem.texto}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <h3 className="text-base font-semibold">Seus aparelhos</h3>
        {aparelhos.length === 0 ? (
          <p className="text-base text-slate-800">Você ainda não ativou avisos em nenhum aparelho.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {aparelhos.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-300 p-3">
                <div>
                  <p className="font-semibold">{a.nome}</p>
                  <p className="text-sm text-slate-800">
                    Ativado em {dataBr(a.ativado_em)} · {a.estado === "ativo" ? "Ativo" : "Desativado"}
                  </p>
                </div>
                <button type="button" onClick={() => remover(a.id)} disabled={ocupado} aria-label={`Remover o aparelho ${a.nome}`} className={`${botao} border border-slate-500`}>
                  Remover
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

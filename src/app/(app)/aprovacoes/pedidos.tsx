"use client";
import { useActionState } from "react";
import { BotaoEnviar } from "@/components/Botao";
import { classesCartao } from "@/components/base/Cartao";
import { CirculoDeIniciais, iniciaisDePessoa } from "@/components/base/CirculoDeIniciais";
import { Etiqueta } from "@/components/base/Etiqueta";
import { FilaDeCartoes } from "@/components/padroes/FilaDeCartoes";
import { MensagemErro } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { PedidoPendente } from "@/lib/ministerios/consultas";
import { decidirPedido } from "./actions";

// Data no formato brasileiro e fuso de São Paulo (constituição, restrições técnicas).
const formatarData = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(
    new Date(iso),
  );

export function PedidosDeEntrada({ pedidos }: { pedidos: PedidoPendente[] }) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(decidirPedido, {});

  return (
    <>
      <MensagemErro texto={estado.erro} />
      {pedidos.length === 0 ? (
        <p className={`${classesCartao()} text-base text-tinta-suave`}>Nenhum pedido de entrada aguardando decisão.</p>
      ) : (
        <FilaDeCartoes
          itens={pedidos.map((p) => ({ ...p, id: p.pedido_id }))}
          rotulo="Pedidos de entrada"
          rotuloMais="Mostrar mais pedidos"
          rotuloDaBusca="Buscar pedido por nome"
          renderizar={(p) => (
            <li key={p.pedido_id} className={`${classesCartao()} flex flex-col gap-3.5`}>
              <div className="flex items-center gap-3">
                <CirculoDeIniciais texto={iniciaisDePessoa(p.nome)} tom="logo" tamanho={44} />
                <div className="min-w-0">
                  <p className="break-words text-base font-extrabold leading-snug">{p.nome}</p>
                  <p className="text-sm text-tinta-suave">
                    Pediu para entrar em <span className="font-bold text-tinta">{p.ministerio_nome}</span>
                  </p>
                  <p className="text-sm text-tinta-suave">Pedido em {formatarData(p.criado_em)}</p>
                </div>
              </div>
              {p.conta_pendente && (
                <p>
                  <Etiqueta tom="neutra">Conta nova: Aceitar também ativa a conta.</Etiqueta>
                </p>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                {(["aceitar", "recusar"] as const).map((decisao) => (
                  <form key={decisao} action={acao}>
                    <input type="hidden" name="pedido" value={p.pedido_id} />
                    <input type="hidden" name="decisao" value={decisao} />
                    <BotaoEnviar
                      variante={decisao === "aceitar" ? "primario" : "secundario"}
                      aria-label={`${decisao === "aceitar" ? "Aceitar" : "Recusar"} ${p.nome} em ${p.ministerio_nome}`}
                    >
                      {decisao === "aceitar" ? "Aceitar" : "Recusar"}
                    </BotaoEnviar>
                  </form>
                ))}
              </div>
            </li>
          )}
        />
      )}
    </>
  );
}

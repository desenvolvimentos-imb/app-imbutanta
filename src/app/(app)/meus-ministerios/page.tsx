import type { Metadata } from "next";
import { BotaoCancelarPedido, BotaoPedirEntrada } from "@/components/AcoesPedido";
import { classesCartao } from "@/components/base/Cartao";
import { CartaoResumoMinisterio } from "@/components/CartaoResumoMinisterio";
import { CirculoDeIniciais, iniciaisDeMinisterio } from "@/components/base/CirculoDeIniciais";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { exigirAcesso } from "@/lib/auth/sessao";
import {
  listarMeusPedidos,
  listarMinhasParticipacoes,
  listarMinisteriosAtivos,
  listarParticipantes,
  pedidosRelevantes,
} from "@/lib/ministerios/consultas";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";

export const metadata: Metadata = { title: "Meus ministérios" };

// "Meus ministérios": a tela existe para todos, inclusive para quem não participa de nenhum (RF-033).
export default async function PaginaMeusMinisterios() {
  await exigirAcesso("/meus-ministerios");

  const [participacoes, todosPedidos, ativos] = await Promise.all([
    listarMinhasParticipacoes(),
    listarMeusPedidos(),
    listarMinisteriosAtivos(),
  ]);

  // Quem faz parte de cada ministério (nome e papel; a função do banco nunca devolve email): só o resumo vai ao cartão.
  const colegas = await Promise.all(participacoes.map((p) => listarParticipantes(p.ministerio_id)));

  const pedidos = pedidosRelevantes(todosPedidos);
  const participaDe = new Set(participacoes.map((p) => p.ministerio_id));
  const comPendente = new Set(pedidos.filter((p) => p.situacao === "pendente").map((p) => p.ministerio_id));
  const disponiveis = ativos.filter((m) => !participaDe.has(m.id) && !comPendente.has(m.id));

  return (
    <>
      <h1 className="text-[28px] leading-tight">Meus ministérios</h1>

      {participacoes.length === 0 ? (
        <EstadoVazio
          icone="pessoas"
          titulo="Você ainda não participa de nenhum ministério."
          texto="Peça para entrar em um deles logo abaixo; o líder decide."
        />
      ) : (
        <GradeDeCartoes>
          {participacoes.map((p, i) => (
            <li key={p.ministerio_id}>
              <CartaoResumoMinisterio
                id={p.ministerio_id}
                nome={p.nome}
                descricao={p.descricao}
                papel={p.papel}
                quantidade={colegas[i].length}
                lideres={colegas[i].filter((c) => c.papel === "lider").map((c) => c.nome)}
              />
            </li>
          ))}
        </GradeDeCartoes>
      )}

      {pedidos.length > 0 && (
        <section aria-labelledby="titulo-meus-pedidos" className="flex flex-col gap-3">
          <h2 id="titulo-meus-pedidos" className="text-[19px] leading-snug">
            Meus pedidos
          </h2>
          <GradeDeCartoes>
            {pedidos.map((p) => (
              <li key={p.id} className={`${classesCartao()} flex flex-col gap-3`}>
                <div className="flex items-center gap-3.5">
                  <CirculoDeIniciais texto={iniciaisDeMinisterio(p.ministerio_nome)} tom="logo" />
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                    <span className="break-words text-[17px] font-extrabold leading-snug">{p.ministerio_nome}</span>
                    {p.situacao === "pendente" ? (
                      <Etiqueta tom="atencao" icone="relogio">
                        Aguardando o líder
                      </Etiqueta>
                    ) : (
                      <Etiqueta tom="erro">Recusado</Etiqueta>
                    )}
                  </div>
                </div>
                {p.situacao === "pendente" && (
                  <BotaoCancelarPedido pedidoId={p.id} ministerioId={p.ministerio_id} nome={p.ministerio_nome} />
                )}
              </li>
            ))}
          </GradeDeCartoes>
        </section>
      )}

      <section aria-labelledby="titulo-pedir" className="flex flex-col gap-3">
        <h2 id="titulo-pedir" className="text-[19px] leading-snug">
          Pedir para entrar em outro ministério
        </h2>
        {disponiveis.length === 0 ? (
          <p className={`${classesCartao()} text-base text-tinta-suave`}>Não há outros ministérios disponíveis para pedir agora.</p>
        ) : (
          <GradeDeCartoes>
            {disponiveis.map((m) => (
              <li key={m.id} className={`${classesCartao()} flex flex-col gap-3`}>
                <div className="flex items-center gap-3.5">
                  <CirculoDeIniciais texto={iniciaisDeMinisterio(m.nome)} tom="logo" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="break-words text-[17px] font-extrabold leading-snug">{m.nome}</p>
                    {m.descricao && <p className="text-sm text-tinta-suave">{m.descricao}</p>}
                  </div>
                </div>
                <BotaoPedirEntrada ministerioId={m.id} nome={m.nome} />
              </li>
            ))}
          </GradeDeCartoes>
        )}
      </section>
    </>
  );
}

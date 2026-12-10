import type { Metadata } from "next";
import Link from "next/link";
import { BotaoCancelarPedido, BotaoPedirEntrada } from "@/components/AcoesPedido";
import { classesCartao } from "@/components/base/Cartao";
import { CirculoDeIniciais, iniciaisDeMinisterio } from "@/components/base/CirculoDeIniciais";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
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

const ROTULO_PAPEL = { lider: "Você lidera", participante: "Participante" } as const;

// "Meus ministérios": a tela existe para todos, inclusive para quem não participa de nenhum (RF-033).
export default async function PaginaMeusMinisterios() {
  await exigirAcesso("/meus-ministerios");

  const [participacoes, todosPedidos, ativos] = await Promise.all([
    listarMinhasParticipacoes(),
    listarMeusPedidos(),
    listarMinisteriosAtivos(),
  ]);

  // Quem faz parte de cada ministério (nome e papel; a função do banco nunca devolve email).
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
              {/* O cartão inteiro leva à central do ministério: o link (nome acessível "Abrir …") estica sobre o cartão. */}
              <section
                aria-labelledby={`min-${p.ministerio_id}`}
                className={`${classesCartao()} relative flex h-full flex-col gap-3 hover:bg-fundo`}
              >
                <div className="flex items-center gap-3.5">
                  <CirculoDeIniciais texto={iniciaisDeMinisterio(p.nome)} tom="logo" />
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                    <h2 id={`min-${p.ministerio_id}`} className="break-words text-[17px] leading-snug">
                      {p.nome}
                    </h2>
                    <Etiqueta tom={p.papel === "lider" ? "neutra" : "discreta"}>{ROTULO_PAPEL[p.papel]}</Etiqueta>
                  </div>
                  <Link
                    href={`/ministerios/${p.ministerio_id}`}
                    className="flex size-11 shrink-0 items-center justify-center rounded-controle text-tinta-suave after:absolute after:inset-0 after:rounded-cartao focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-marca"
                  >
                    <span className="sr-only">Abrir {p.nome}</span>
                    <Icone nome="seta" tamanho={20} />
                  </Link>
                </div>
                {p.descricao && <p className="text-sm text-tinta-suave">{p.descricao}</p>}
                <div>
                  <p className="text-sm font-bold text-tinta-suave">Quem faz parte</p>
                  <ul className="mt-1 flex flex-col gap-1 text-base">
                    {colegas[i].map((c) => (
                      <li key={c.perfil_id}>
                        {c.nome}
                        {c.papel === "lider" && <span className="ml-2 text-sm text-tinta-suave">(líder)</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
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

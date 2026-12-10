import type { Metadata } from "next";
import Link from "next/link";
import { AlternadorDeVisao } from "@/components/AlternadorDeVisao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { classesBotao } from "@/components/estilos-botao";
import { FiltroDaAgenda } from "@/components/FiltroDaAgenda";
import { GradeDoMes } from "@/components/GradeDoMes";
import { ListaDaAgenda } from "@/components/ListaDaAgenda";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarJanela, listarMes, meusMinisterios, ministeriosDoFiltro } from "@/lib/agenda/consultas";
import { aplicarFiltro, janelaDaLista, lerParametros } from "@/lib/agenda/filtros";
import { hojeEmBrasilia, mesDe, nomeDoMes } from "@/lib/agenda/formatar";
import { faixaDaGrade, mesAnterior, mesSeguinte } from "@/lib/agenda/grade";
import { enderecoDaAgenda } from "@/lib/agenda/url";

export const metadata: Metadata = { title: "Agenda" };

// Agenda da igreja (feature 024). QUEM vê cada evento é decidido pelo banco: aqui só se lista o que ele devolve. As duas visões (lista e mês)
// vêm prontas e o CSS escolhe a padrão por largura; a escolha da pessoa fica no aparelho (AlternadorDeVisao).
export default async function PaginaAgenda({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const perfil = await exigirAcesso("/agenda");
  const hoje = hojeEmBrasilia();
  const parametros = lerParametros(await searchParams, hoje);
  const { filtro, mes } = parametros;
  const janela = janelaDaLista(hoje, parametros.dias, parametros.anteriores);
  const faixa = faixaDaGrade(mes);
  const [naJanela, noMes, meus, ministerios] = await Promise.all([
    listarJanela(janela.de, janela.ate),
    listarMes(faixa.de, faixa.ate),
    meusMinisterios(),
    ministeriosDoFiltro(),
  ]);
  const itensDaLista = aplicarFiltro(naJanela, filtro, meus);
  const itensDoMes = aplicarFiltro(noMes, filtro, meus);
  const gerencia = perfil.papel === "administrador" || perfil.lidera;

  const vazio = (
    <EstadoVazio
      icone="calendario"
      titulo={parametros.anteriores ? "Nenhum evento nos últimos 30 dias." : "Nenhum evento por enquanto."}
      texto={filtro.tipo === "todos" ? "Quando houver um evento marcado, ele aparece aqui." : "Nenhum evento para este filtro. Tente ver todos."}
      acao={
        gerencia ? (
          <Link href="/agenda/gerenciar/novo" className={classesBotao("primario")}>
            Novo evento
          </Link>
        ) : undefined
      }
    />
  );

  const lista =
    itensDaLista.length === 0 && !parametros.anteriores ? (
      vazio
    ) : itensDaLista.length === 0 ? (
      <>
        {vazio}
        <Link href={enderecoDaAgenda({ filtro, mes })} scroll={false} className={`${classesBotao("secundario")} sm:!w-auto sm:self-center sm:px-8`}>
          Voltar para os próximos eventos
        </Link>
      </>
    ) : (
      <ListaDaAgenda itens={itensDaLista} hoje={hoje} parametros={parametros} />
    );

  const navegacaoDoMes = (
    <nav aria-label="Mês" className="flex flex-wrap items-center gap-2">
      <Link href={enderecoDaAgenda({ filtro, mes: mesAnterior(mes) })} scroll={false} className={classesBotao("secundario")} aria-label="Mês anterior">
        ‹
      </Link>
      <h2 className="min-w-40 text-center font-titulo text-lg font-extrabold capitalize text-tinta" aria-live="polite">
        {nomeDoMes(mes)}
      </h2>
      <Link href={enderecoDaAgenda({ filtro, mes: mesSeguinte(mes) })} scroll={false} className={classesBotao("secundario")} aria-label="Próximo mês">
        ›
      </Link>
      {mes !== mesDe(hoje) && (
        <Link href={enderecoDaAgenda({ filtro })} scroll={false} className={classesBotao("link")}>
          Hoje
        </Link>
      )}
    </nav>
  );

  const visaoMes = (
    <div className="flex flex-col gap-4">
      {navegacaoDoMes}
      <GradeDoMes key={`${mes}|${hoje}`} mes={mes} hoje={hoje} itens={itensDoMes} filtro={filtro} />
    </div>
  );

  return (
    <>
      <h1 className="text-[28px] leading-tight">Agenda</h1>
      <FiltroDaAgenda parametros={parametros} ministerios={ministerios} />
      <AlternadorDeVisao lista={lista} mes={visaoMes} />
    </>
  );
}

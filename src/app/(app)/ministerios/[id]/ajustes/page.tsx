import type { Metadata } from "next";
import { BotaoHistoricoDoItem } from "@/components/historico/BotaoHistoricoDoItem";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AbasDoMinisterio } from "@/components/AbasDoMinisterio";
import { AcaoComConfirmacao } from "@/components/AcaoComConfirmacao";
import { FuncoesDoMinisterio } from "@/components/FuncoesDoMinisterio";
import { CombinadosComPessoas } from "@/components/louvor/CombinadosComPessoas";
import { RegrasDaEscala } from "@/components/louvor/RegrasDaEscala";
import { OQueSempreVale } from "@/components/louvor/ResumoDasRegras";
import { MensagemInfo } from "@/components/MensagemErro";
import { Etiqueta } from "@/components/base/Etiqueta";
import { classesCartao } from "@/components/base/Cartao";
import { exigirAcesso } from "@/lib/auth/sessao";
import { contarEscalasFuturas } from "@/lib/escalas/consultas";
import { ehGestorDoMinisterio } from "@/lib/escalas/gestao";
import { linhasDeAjuste } from "@/lib/louvor/ajustes";
import { dataHoraBrasileira } from "@/lib/louvor/formato";
import { lerConjuntoRegras, listarDadosApoio, ministerioTemGeracao } from "@/lib/louvor/dados";
import { listarMinisterios, listarPessoasAprovadas, obterMinisterio } from "@/lib/ministerios/consultas";
import { desativarMinisterio } from "../actions";
import { FormularioEditarMinisterio, FormularioReativarMinisterio } from "../formularios";

export const metadata: Metadata = { title: "Ajustes do ministério" };

// Ajustes (027): como o ministério funciona. Só para quem gere; os demais recebem "não encontrado". Nome e descrição; com regras,
// como a escala é montada e os combinados com pessoas (037); e, só para o administrador, desativar ou reativar. O banco confere de novo em cada ação.
export default async function PaginaAjustes({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const perfil = await exigirAcesso(`/ministerios/${id}/ajustes`);
  const ministerio = await obterMinisterio(id);
  if (!ministerio || !(await ehGestorDoMinisterio(perfil, ministerio.id))) notFound();

  const ehAdmin = perfil.papel === "administrador";
  const temGeracao = ministerio.ativo ? await ministerioTemGeracao(ministerio.id) : false;
  const [conjunto, apoio, pessoas, escalasFuturas, todos] = await Promise.all([
    temGeracao ? lerConjuntoRegras(ministerio.id) : Promise.resolve(null),
    temGeracao ? listarDadosApoio(ministerio.id) : Promise.resolve(null),
    ehAdmin && !ministerio.ativo ? listarPessoasAprovadas() : Promise.resolve([]),
    ehAdmin && ministerio.ativo ? contarEscalasFuturas(ministerio.id) : Promise.resolve(0),
    ehAdmin && ministerio.ativo ? listarMinisterios() : Promise.resolve([]),
  ]);
  const linhas = conjunto ? linhasDeAjuste(conjunto.vigente.regras) : [];
  // Funções que só um ministério pode ter: de quem são hoje, se não forem deste.
  const outros = todos.filter((m) => m.id !== ministerio.id);
  const donos = { ordem: outros.find((m) => m.organiza_culto)?.nome ?? null, musicas: outros.find((m) => m.cuida_das_musicas)?.nome ?? null };
  // Antes de o administrador confirmar a desativação, o app diz quantas escalas futuras serão canceladas.
  const alertaEscalas =
    escalasFuturas === 0
      ? ""
      : escalasFuturas === 1
        ? " Isto cancelará 1 escala futura (ela continua visível, marcada como cancelada)."
        : ` Isto cancelará ${escalasFuturas} escalas futuras (elas continuam visíveis, marcadas como canceladas).`;
  const dataDesativacao = ministerio.desativado_em
    ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date(ministerio.desativado_em))
    : null;

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="break-words text-[28px] leading-tight">Ajustes</h1>
        <p><Etiqueta>{ministerio.nome}</Etiqueta></p>
      </header>
      <AbasDoMinisterio ministerio={ministerio} atual="ajustes" gere participa />
      {!ministerio.ativo && (
        <MensagemInfo texto={`Ministério desativado${dataDesativacao ? ` em ${dataDesativacao}` : ""}. O histórico foi preservado.`} />
      )}

      <section aria-labelledby="titulo-dados" className="flex flex-col gap-4">
        <h2 id="titulo-dados" className="text-[19px] leading-snug">Nome e descrição</h2>
        {ehAdmin ? (
          <FormularioEditarMinisterio ministerio={ministerio} />
        ) : (
          <div className={`${classesCartao("padrao")} flex flex-col gap-1`}>
            <p className="break-words text-base font-bold">{ministerio.nome}</p>
            {ministerio.descricao && <p className="text-base text-tinta-suave">{ministerio.descricao}</p>}
            <p className="pt-1 text-sm text-tinta-suave">Só o administrador altera o nome e a descrição.</p>
          </div>
        )}
      </section>

      {ministerio.ativo && (
        <section aria-labelledby="titulo-funcoes" className="flex flex-col gap-3">
          <h2 id="titulo-funcoes" className="text-[19px] leading-snug">O que este ministério faz</h2>
          <FuncoesDoMinisterio
            key={[ministerio.serve_no_culto, ministerio.organiza_culto, ministerio.so_lideres_organizam, ministerio.cuida_das_musicas].join()}
            ministerio={ministerio} donos={donos} edita={ehAdmin}
          />
        </section>
      )}

      {conjunto && apoio && (
        <>
          <section aria-labelledby="titulo-regras" className={`${classesCartao("padrao")} flex flex-col gap-3`}>
            <h2 id="titulo-regras" className="text-[19px] leading-snug">Como a escala é montada</h2>
            <RegrasDaEscala ministerioId={ministerio.id} numero={conjunto.vigente.numero} linhas={linhas}
                            funcoesSemLimite={apoio.funcoes.map((f) => f.nome).filter((f) => !linhas.some((l) => l.podeTirar && l.titulo === `${f} serve até`))} />
            <OQueSempreVale regras={conjunto.vigente.regras} />
            <p className="border-t border-linha-suave pt-3 text-base text-tinta-suave">
              {conjunto.vigente.publicadaPorNome ? `Última mudança em ${dataHoraBrasileira(conjunto.vigente.publicadaEm)}, por ${conjunto.vigente.publicadaPorNome}. ` : "São as regras com que o app começou. "}
              {conjunto.vigente.numero > 1 && (
                <Link href={`/ministerios/${ministerio.id}/louvor/regras/historico`} className="font-bold text-marca underline underline-offset-4">Ver mudanças anteriores</Link>
              )}
            </p>
          </section>
          <section aria-labelledby="titulo-combinados" className={`${classesCartao("padrao")} flex flex-col gap-3`}>
            <h2 id="titulo-combinados" className="text-[19px] leading-snug">Combinados com pessoas</h2>
            <CombinadosComPessoas ministerioId={ministerio.id} apoio={apoio} />
          </section>
        </>
      )}

      {ehAdmin && (
        <section aria-labelledby="titulo-situacao" className="flex flex-col gap-4">
          <h2 id="titulo-situacao" className="text-[19px] leading-snug">{ministerio.ativo ? "Desativar ministério" : "Reativar ministério"}</h2>
          {ministerio.ativo ? (
            <AcaoComConfirmacao
              rotulo="Desativar ministério"
              rotuloConfirmar="Confirmar desativação"
              alerta={`O ministério sai da lista de ativos e deixa de receber pedidos. Participantes e histórico continuam registrados.${alertaEscalas}`}
              acao={desativarMinisterio}
              campos={{ id: ministerio.id }}
            />
          ) : (
            <FormularioReativarMinisterio id={ministerio.id} pessoas={pessoas} />
          )}
        </section>
      )}
      <BotaoHistoricoDoItem ministerio={id} />
    </>
  );
}

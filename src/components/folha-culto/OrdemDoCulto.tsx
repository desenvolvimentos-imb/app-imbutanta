import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { TextoComReferencias } from "@/components/biblia/TextoComReferencias";
import type { Catalogo } from "@/lib/biblia/catalogo";
import type { VisaoDaFolha } from "@/lib/folha-culto/visao";

export function OrdemDoCulto({ ordem, duracaoPrevista, catalogo }: Pick<VisaoDaFolha, "ordem" | "duracaoPrevista"> & {
  catalogo: Catalogo | null;
}) {
  return (
    <section aria-labelledby="titulo-ordem-culto" className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="titulo-ordem-culto" className="text-xl">Ordem do culto</h2>
        {ordem?.situacao === "em_edicao" && (
          <Etiqueta tom="atencao" icone="informacao">Em edição — as pessoas escaladas não veem</Etiqueta>
        )}
      </div>
      {duracaoPrevista !== null && <p className="text-sm text-tinta-suave">Duração prevista: {duracaoPrevista} min</p>}
      {!ordem ? (
        <EstadoVazio icone="livro" titulo="A ordem do culto ainda não foi publicada" />
      ) : ordem.momentos.length === 0 ? (
        <EstadoVazio icone="livro" titulo="A ordem do culto ainda não tem momentos" />
      ) : (
        <ol className="list-decimal divide-y divide-linha-suave pl-7 marker:font-semibold marker:text-tinta-suave">
          {ordem.momentos.map((momento) => (
            <li key={momento.posicao} className="py-3 pl-1 break-words">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h3 className="text-base"><TextoComReferencias texto={momento.titulo} catalogo={catalogo} /></h3>
                {momento.meu && <Etiqueta>Sua parte</Etiqueta>}
                {momento.duracao_minutos !== null && (
                  <span className="text-sm text-tinta-suave">{momento.duracao_minutos} min</span>
                )}
              </div>
              {momento.responsavel && <p className="text-sm text-tinta-suave">{momento.responsavel.nome}</p>}
              {momento.observacao && (
                <p className="mt-1 whitespace-pre-wrap">
                  <TextoComReferencias texto={momento.observacao} catalogo={catalogo} />
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

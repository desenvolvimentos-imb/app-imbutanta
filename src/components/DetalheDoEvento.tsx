// O corpo do evento (024, RF-009 a RF-012): título, tipo (ícone + texto), data e horário, local, ministério, descrição e, se houve edição, "editado em".
// A descrição é TEXTO: o que parece link `https` vira link; o resto aparece como texto (nunca HTML). Reutilizada na prévia do formulário.
import { TextoCampo } from "@/components/biblia/TextoCampo";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import { dataCurta, textoDaData, textoDoHorario } from "@/lib/agenda/formatar";
import { textoDaRegra } from "@/lib/agenda/repeticao";
import { dividirDescricao, linkValido } from "@/lib/agenda/texto";
import { DADOS_DO_TIPO, type Ocorrencia } from "@/lib/agenda/tipos";

type Dados = Pick<Ocorrencia, "titulo" | "tipo" | "data" | "hora_inicio" | "hora_fim" | "dia_inteiro" | "local" | "ministerio_nome" | "descricao" | "link" | "cancelada" | "repeticao" | "so_lideranca"> & {
  editado_em?: string | null;
};

export function DetalheDoEvento({ o }: { o: Dados }) {
  const tipo = DADOS_DO_TIPO[o.tipo];
  const editado = o.editado_em ? dataCurta(o.editado_em.slice(0, 10)) : null;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 text-[13px] font-bold text-tinta-suave">
        <span className="inline-flex items-center gap-1">
          <Icone nome={tipo.icone} tamanho={20} className="size-4" />
          {tipo.rotulo}
        </span>
        {o.so_lideranca && <Etiqueta tom="discreta">Só liderança</Etiqueta>}
        {o.cancelada && <Etiqueta tom="atencao">Cancelado</Etiqueta>}
      </div>
      <h1 className={`break-words text-[28px] leading-tight ${o.cancelada ? "line-through" : ""}`}><TextoCampo texto={o.titulo} /></h1>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-base">
        <dt className="font-bold">Quando</dt>
        <dd>
          {textoDaData(o.data)} · {textoDoHorario(o)}
        </dd>
        {o.repeticao !== "nao_repete" && (
          <>
            <dt className="font-bold">Repetição</dt>
            <dd>{textoDaRegra(o.repeticao)}</dd>
          </>
        )}
        {o.local && (
          <>
            <dt className="font-bold">Local</dt>
            <dd className="break-words"><TextoCampo texto={o.local} /></dd>
          </>
        )}
        <dt className="font-bold">Ministério</dt>
        <dd>{o.ministerio_nome ?? "Igreja toda"}</dd>
        {o.link && linkValido(o.link) && (
          <>
            <dt className="font-bold">Link</dt>
            <dd className="break-all">
              <a href={o.link} target="_blank" rel="noopener noreferrer nofollow" className="text-marca underline">
                {o.link}
              </a>
            </dd>
          </>
        )}
      </dl>
      {o.descricao && (
        <p className="whitespace-pre-wrap break-words" data-testid="descricao-do-evento">
          {dividirDescricao(o.descricao).map((p, i) =>
            p.tipo === "link" ? (
              <a key={i} href={p.valor} target="_blank" rel="noopener noreferrer nofollow" className="text-marca underline">
                {p.valor}
              </a>
            ) : (
              <span key={i}><TextoCampo texto={p.valor} /></span>
            ),
          )}
        </p>
      )}
      {editado && <p className="text-[13px] text-tinta-suave">Editado em {editado}</p>}
    </>
  );
}

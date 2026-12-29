"use client";
// O líder preenche ou corrige as respostas de um participante, também com a consulta fechada
// (RF-021). Uma pessoa por bloco; usa as mesmas opções da tela do participante.
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { FilaDeCartoes } from "@/components/padroes/FilaDeCartoes";
import { BotaoEnviar } from "@/components/Botao";
import { classesCartao } from "@/components/base/Cartao";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { OpcoesDeDisponibilidade } from "@/components/OpcoesDeDisponibilidade";
import { formatarDataConsulta } from "@/lib/disponibilidade/datas";
import type { DataDaGrade, LinhaDaGrade } from "@/lib/disponibilidade/consultas";
import type { EstadoForm } from "@/lib/auth/estado-form";

type Props = {
  acao: (anterior: EstadoForm, formData: FormData) => Promise<EstadoForm>;
  ministerioId: string;
  consultaId: string;
  datas: DataDaGrade[];
  pessoa: LinhaDaGrade;
};

export function PreencherResposta({ acao, ministerioId, consultaId, datas, pessoa }: Props) {
  const [estado, executar] = useActionState<EstadoForm, FormData>(acao, {});
  const detalhes = useRef<HTMLDetailsElement>(null);
  // Os campos só existem depois de abrir (037): com a equipe inteira, eram mais de cem campos escondidos na página.
  const [aberto, setAberto] = useState(false);
  // O link "Corrigir" da grade aponta para #corrigir-<pessoa>: abre o bloco e leva até ele.
  useEffect(() => {
    const abrirSeForEste = () => {
      if (window.location.hash === `#corrigir-${pessoa.perfil_id}` && detalhes.current) {
        detalhes.current.open = true;
        detalhes.current.scrollIntoView({ block: "start" });
      }
    };
    abrirSeForEste();
    window.addEventListener("hashchange", abrirSeForEste);
    return () => window.removeEventListener("hashchange", abrirSeForEste);
  }, [pessoa.perfil_id]);
  const chave = JSON.stringify(Object.entries(pessoa.respostas).map(([id, r]) => [id, r.resposta, r.preenchida_pelo_lider]));
  return (
    <details ref={detalhes} onToggle={(e) => { if (e.currentTarget.open) setAberto(true); }} id={`corrigir-${pessoa.perfil_id}`} className={`${classesCartao("padrao")} p-3!`}>
      <summary className="min-h-12 cursor-pointer rounded-controle px-1 text-base font-bold leading-12 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca">Preencher ou corrigir: {pessoa.nome}</summary>
      {aberto && <form action={executar} className="mt-3 flex flex-col gap-3" key={chave}>
        <MensagemErro texto={estado.erro} />
        <MensagemInfo texto={estado.info} />
        <input type="hidden" name="ministerio" value={ministerioId} />
        <input type="hidden" name="consulta" value={consultaId} />
        <input type="hidden" name="perfil" value={pessoa.perfil_id} />
        {datas.map((d) => (
          <fieldset key={d.id} className="min-w-0">
            <legend className="mb-2 p-0 text-base font-bold">
              {formatarDataConsulta(d.data)}{d.rotulo && ` · ${d.rotulo}`}
            </legend>
            <input type="hidden" name="datas_ids" value={d.id} />
            <OpcoesDeDisponibilidade nome={`resp_${d.id}`} atual={pessoa.respostas[d.id]?.resposta ?? ""} />
          </fieldset>
        ))}
        <BotaoEnviar tamanho="formulario">Salvar respostas de {pessoa.nome}</BotaoEnviar>
      </form>}
    </details>
  );
}

/** Todas as pessoas da consulta, uma linha cada (formulário ao abrir), com busca e "Mostrar mais" (022). Fica aqui, no lado do
 *  cliente, porque a função que desenha cada linha não pode atravessar da página (servidor) para a fila. */
export function ListaPreencherRespostas({ acao, ministerioId, consultaId, datas, participantes }: Omit<Props, "pessoa"> & { participantes: LinhaDaGrade[] }) {
  const itens = useMemo(() => participantes.map((p) => ({ ...p, id: p.perfil_id })), [participantes]);
  return (
    <FilaDeCartoes
      itens={itens}
      rotulo="Preencher ou corrigir respostas"
      rotuloMais="Mostrar mais pessoas"
      rotuloDaBusca="Buscar pessoa por nome"
      className="flex flex-col gap-3"
      ancora={(p) => `corrigir-${p.perfil_id}`}
      renderizar={(p) => (
        <li key={p.perfil_id}>
          <PreencherResposta acao={acao} ministerioId={ministerioId} consultaId={consultaId} datas={datas} pessoa={p} />
        </li>
      )}
    />
  );
}

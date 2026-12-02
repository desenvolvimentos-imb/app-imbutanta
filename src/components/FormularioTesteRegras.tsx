"use client";
// Formulário do TESTE DE REGRAS (006): escolhe as datas da consulta (do mesmo mês) e executa. O envio é
// feito à mão, e as datas ficam em estado: depois de uma ação o React 19 limpa o formulário, o que
// desmarcaria as datas escolhidas.
import { useActionState, useState, useTransition, type FormEvent } from "react";
import { executarTeste } from "@/app/(app)/ministerios/[id]/louvor/regras/acoes";
import { formatarDataConsulta } from "@/lib/disponibilidade/datas";
import type { EstadoTeste } from "@/lib/louvor/estado";
import { BotaoEnviar } from "./Botao";
import { ListaErrosRegras } from "./ListaErrosRegras";
import { ResultadoTesteRegras } from "./ResultadoTesteRegras";

type Props = {
  ministerioId: string;
  consulta: { id: string; titulo: string };
  datas: { data: string; rotulo: string; passada: boolean }[];
};

export function FormularioTesteRegras({ ministerioId, consulta, datas }: Props) {
  const [estado, acao] = useActionState<EstadoTeste, FormData>(executarTeste, {});
  const [testando, iniciar] = useTransition();
  const [escolhidas, setEscolhidas] = useState<string[]>([]);
  const futuras = datas.filter((d) => !d.passada);

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    iniciar(() => acao(new FormData(evento.currentTarget)));
  };
  const alternar = (data: string, marcada: boolean) =>
    setEscolhidas((atual) => (marcada ? [...atual, data] : atual.filter((d) => d !== data)).sort());
  const mesmoMes = escolhidas.every((d) => d.slice(0, 7) === escolhidas[0].slice(0, 7));

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
        <input type="hidden" name="ministerio" value={ministerioId} />
        <input type="hidden" name="consulta" value={consulta.id} />
        {escolhidas.map((d) => <input key={d} type="hidden" name="datas" value={d} />)}
        <fieldset className="flex min-w-0 flex-col gap-2 rounded-lg border border-slate-400 p-4">
          <legend className="px-1 text-base font-semibold">Datas de “{consulta.titulo}”</legend>
          <p className="text-sm text-slate-700">Escolha datas do mesmo mês, de hoje em diante.</p>
          {futuras.length === 0 && <p className="text-base">Esta consulta não tem datas de hoje em diante.</p>}
          {futuras.map((d) => (
            <label key={d.data} className="flex min-h-11 items-center gap-3 text-base">
              <input type="checkbox" className="size-5" checked={escolhidas.includes(d.data)} onChange={(e) => alternar(d.data, e.target.checked)} />
              <span>
                {formatarDataConsulta(d.data)}
                {d.rotulo && <span className="text-slate-700"> ({d.rotulo})</span>}
              </span>
            </label>
          ))}
        </fieldset>
        {escolhidas.length > 0 && !mesmoMes && (
          <p role="alert" className="rounded-lg border border-red-800 bg-red-50 p-3 text-base text-red-900">Todas as datas devem ser do mesmo mês.</p>
        )}
        {estado.erro && <p role="alert" className="rounded-lg border border-red-800 bg-red-50 p-3 text-base text-red-900">{estado.erro}</p>}
        <ListaErrosRegras erros={estado.erros ?? []} titulo="Não foi possível testar:" />
        <BotaoEnviar disabled={testando || escolhidas.length === 0 || !mesmoMes}>{testando ? "Testando as regras…" : "Testar as regras"}</BotaoEnviar>
        {testando && <p role="status" className="text-base text-slate-800">Testando as regras… isto pode levar alguns segundos.</p>}
      </form>
      {estado.resultado && !testando && <ResultadoTesteRegras teste={estado.resultado} />}
    </div>
  );
}

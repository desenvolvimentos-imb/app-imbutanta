"use client";
// Formulário do TESTE DE REGRAS (006): escolhe as datas da consulta (do mesmo mês) e executa. O envio é
// feito à mão, e as datas ficam em estado: depois de uma ação o React 19 limpa o formulário, o que
// desmarcaria as datas escolhidas.
import { useActionState, useState, useTransition, type FormEvent } from "react";
import { executarTeste } from "@/app/(app)/ministerios/[id]/louvor/regras/acoes";
import { formatarDataConsulta } from "@/lib/disponibilidade/datas";
import type { EstadoTeste } from "@/lib/louvor/estado";
import { Opcao } from "@/components/base/Opcao";
import { AcoesDoFormulario, SecaoDeFormulario } from "@/components/padroes/FormularioEmSecoes";
import { BotaoEnviar } from "./Botao";
import { ListaErrosRegras } from "./ListaErrosRegras";
import { MensagemErro, MensagemInfo } from "./MensagemErro";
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
    <div className="flex flex-col gap-6">
      <form onSubmit={enviar} noValidate className="flex flex-col gap-6">
        <input type="hidden" name="ministerio" value={ministerioId} />
        <input type="hidden" name="consulta" value={consulta.id} />
        {escolhidas.map((d) => <input key={d} type="hidden" name="datas" value={d} />)}
        <SecaoDeFormulario titulo={`Datas de “${consulta.titulo}”`}>
          <p className="text-sm text-tinta-suave">Escolha datas do mesmo mês, de hoje em diante.</p>
          {futuras.length === 0 && <p className="text-base text-tinta">Esta consulta não tem datas de hoje em diante.</p>}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {futuras.map((d) => (
              <Opcao key={d.data} tipo="caixa" checked={escolhidas.includes(d.data)} onChange={(e) => alternar(d.data, e.target.checked)}
                     rotulo={<>{formatarDataConsulta(d.data)}{d.rotulo && <span className="font-normal text-tinta-suave"> ({d.rotulo})</span>}</>} />
            ))}
          </div>
        </SecaoDeFormulario>
        {escolhidas.length > 0 && !mesmoMes && <MensagemErro texto="Todas as datas devem ser do mesmo mês." />}
        <MensagemErro texto={estado.erro} />
        <ListaErrosRegras erros={estado.erros ?? []} titulo="Não foi possível testar:" />
        {testando && <MensagemInfo texto="Testando as regras… isto pode levar alguns segundos." />}
        <AcoesDoFormulario>
          <BotaoEnviar tamanho="formulario" enviando={testando} textoEnviando="Testando as regras…" disabled={escolhidas.length === 0 || !mesmoMes}>Testar as regras</BotaoEnviar>
        </AcoesDoFormulario>
      </form>
      {estado.resultado && !testando && <ResultadoTesteRegras teste={estado.resultado} />}
    </div>
  );
}

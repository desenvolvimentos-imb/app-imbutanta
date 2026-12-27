"use client";
// "O que este ministério faz" (035), nos Ajustes: o administrador liga as funções do ministério; o líder só vê. Montar a ordem e cuidar das músicas
// são de um ministério por vez: marcar o que hoje é de outro avisa ANTES de salvar, e o botão diz que é uma troca.
import { useActionState, useState } from "react";
import { configurarFuncoes } from "@/app/(app)/ministerios/[id]/actions";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Opcao } from "@/components/base/Opcao";
import { classesCartao } from "@/components/base/Cartao";
import { BotaoEnviar } from "@/components/Botao";
import { MensagemAtencao, MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { Ministerio } from "@/lib/ministerios/consultas";

/** De quem é hoje cada função exclusiva, quando é de OUTRO ministério. */
export type DonosDasFuncoes = { ordem: string | null; musicas: string | null };

const SERVE = "Serve nos cultos";
const ORDEM = "Monta a ordem e a pregação";
const MUSICAS = "Cuida das músicas";

export function FuncoesDoMinisterio({ ministerio, donos, edita }: { ministerio: Ministerio; donos: DonosDasFuncoes; edita: boolean }) {
  const [estado, executar] = useActionState<EstadoForm, FormData>(configurarFuncoes, {});
  const [ordem, setOrdem] = useState(ministerio.organiza_culto);
  const [musicas, setMusicas] = useState(ministerio.cuida_das_musicas);

  if (!edita) {
    const ligadas = [
      ministerio.serve_no_culto && SERVE,
      ministerio.organiza_culto && `${ORDEM} (${ministerio.so_lideres_organizam ? "só os líderes editam" : "toda a equipe edita"})`,
      ministerio.cuida_das_musicas && MUSICAS,
    ].filter((t): t is string => Boolean(t));
    return (
      <div className={`${classesCartao("padrao")} flex flex-col gap-2`}>
        {ligadas.length === 0 ? <p className="text-base">Nenhuma função nos cultos.</p> : (
          <ul className="flex flex-wrap gap-2">{ligadas.map((t) => <li key={t}><Etiqueta>{t}</Etiqueta></li>)}</ul>
        )}
        <p className="text-sm text-tinta-suave">Só o administrador altera.</p>
      </div>
    );
  }

  const trocas = [ordem && donos.ordem && `“${ORDEM}” sai de ${donos.ordem}`, musicas && donos.musicas && `“${MUSICAS}” sai de ${donos.musicas}`].filter(Boolean);
  return (
    <form action={executar} className="flex flex-col gap-3">
      <MensagemErro texto={estado.erro} />
      <MensagemInfo texto={estado.info} />
      <input type="hidden" name="id" value={ministerio.id} />
      <Opcao tipo="caixa" name="serve" value="1" defaultChecked={ministerio.serve_no_culto} rotulo={SERVE} dica="Aparece como equipe na folha do culto" />
      <Opcao tipo="caixa" name="ordem" value="1" checked={ordem} onChange={(e) => setOrdem(e.target.checked)} rotulo={ORDEM} dica={donos.ordem ? `Hoje: ${donos.ordem}` : "Um ministério por vez"} />
      {ordem && (
        <fieldset className="flex flex-col gap-2 pl-4">
          <legend className="mb-2 text-[15px] font-bold">Quem pode editar a folha</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Opcao tipo="radio" name="quem" value="todos" defaultChecked={!ministerio.so_lideres_organizam} rotulo="Toda a equipe" />
            <Opcao tipo="radio" name="quem" value="lideres" defaultChecked={ministerio.so_lideres_organizam} rotulo="Só os líderes" dica="O resto da equipe só vê" />
          </div>
        </fieldset>
      )}
      <Opcao tipo="caixa" name="musicas" value="1" checked={musicas} onChange={(e) => setMusicas(e.target.checked)} rotulo={MUSICAS} dica={donos.musicas ? `Hoje: ${donos.musicas}` : "Um ministério por vez"} />
      {trocas.length > 0 && <MensagemAtencao texto={`Ao salvar, ${trocas.join(" e ")}.`} />}
      <BotaoEnviar variante="secundario" className="lg:w-auto lg:self-start lg:px-8">{trocas.length > 0 ? "Salvar e trocar" : "Salvar funções"}</BotaoEnviar>
    </form>
  );
}

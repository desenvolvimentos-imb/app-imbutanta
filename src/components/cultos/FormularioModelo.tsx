"use client";
// Criar ou editar um modelo de ordem do culto (032).
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { salvarModelo } from "@/app/(app)/cultos/acoes-folha";
import { BotaoDeAcao } from "@/components/BotaoDeAcao";
import { EditorDeMomentos } from "@/components/cultos/EditorDeMomentos";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MensagemErro } from "@/components/MensagemErro";
import { BarraDeAcao } from "@/components/padroes/BarraDeAcao";
import { editavelDoItem, lerMomentos, LIMITES_FOLHA, momentoVazio, type ModeloDeCulto } from "@/lib/cultos/folha";

export function FormularioModelo({ modelo }: { modelo: ModeloDeCulto | null }) {
  const roteador = useRouter();
  const [nome, setNome] = useState(modelo?.nome ?? "");
  const [momentos, setMomentos] = useState(() => (modelo ? modelo.itens.map(editavelDoItem) : [momentoVazio()]));
  const [erro, setErro] = useState<string>();
  const [ocupado, setOcupado] = useState(false);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (ocupado) return;
    const lidos = lerMomentos(momentos);
    if (!lidos.ok) return setErro(lidos.erro);
    setErro(undefined);
    setOcupado(true);
    try {
      const r = await salvarModelo({ id: modelo?.id ?? null, nome, itens: lidos.momentos.map(({ titulo, duracao_min, observacao }) => ({ titulo, duracao_min, observacao })) });
      if (!r.ok) return setErro(r.erro);
      roteador.push("/cultos/modelos");
      roteador.refresh();
    } catch {
      setErro("Sem conexão. Verifique a internet e tente de novo. Nada do que você escreveu foi perdido.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="nome-modelo" className={CLASSES_ROTULO}>Nome do modelo</label>
        <input id="nome-modelo" value={nome} maxLength={LIMITES_FOLHA.nomeModelo} onChange={(e) => setNome(e.target.value)} className={CLASSES_CAMPO} />
      </div>
      <EditorDeMomentos momentos={momentos} aoMudar={setMomentos} />
      <MensagemErro texto={erro} />
      <BarraDeAcao>
        <BotaoDeAcao type="submit" tamanho="formulario" ocupado={ocupado}>Salvar modelo</BotaoDeAcao>
      </BarraDeAcao>
    </form>
  );
}

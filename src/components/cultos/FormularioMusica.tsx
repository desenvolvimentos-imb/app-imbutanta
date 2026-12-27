"use client";
// Cadastrar, editar e arquivar uma música da biblioteca (033). Sem campo de letra nem de cifra: só o link para onde ela está publicada.
import { useActionState } from "react";
import { arquivarMusica, salvarMusica } from "@/app/(app)/cultos/acoes-folha";
import { BotaoEnviar } from "@/components/Botao";
import { Campo } from "@/components/Campo";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { LIMITES_MUSICA, TONS, type Musica } from "@/lib/musicas/tipos";

export function FormularioMusica({ musica }: { musica?: Musica }) {
  const [estado, executar] = useActionState<EstadoForm, FormData>(salvarMusica, {});
  const v = (nome: "titulo" | "autor" | "tom" | "link") => estado.valores?.[nome] ?? (estado.info ? "" : musica?.[nome]) ?? "";
  return (
    <form action={executar} className="flex flex-col gap-4" key={JSON.stringify(estado)}>
      <MensagemErro texto={estado.erro} />
      <MensagemInfo texto={estado.info} />
      {musica && <input type="hidden" name="id" value={musica.id} />}
      <Campo nome="titulo" rotulo="Título" maxLength={LIMITES_MUSICA.titulo} defaultValue={v("titulo")} />
      <Campo nome="autor" rotulo="Autor ou intérprete (opcional)" obrigatorio={false} maxLength={LIMITES_MUSICA.autor} defaultValue={v("autor")} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="tom" className={CLASSES_ROTULO}>Tom (opcional)</label>
        <select id="tom" name="tom" defaultValue={v("tom")} className={CLASSES_CAMPO}>
          <option value="">Não informado</option>
          {TONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <Campo nome="link" rotulo="Link (opcional)" obrigatorio={false} maxLength={LIMITES_MUSICA.link} defaultValue={v("link")} dica="Vídeo, áudio ou cifra publicados em outro site. O app não guarda letra nem cifra, por causa do direito autoral." />
      <BotaoEnviar className="lg:w-auto lg:self-start lg:px-8">Salvar música</BotaoEnviar>
    </form>
  );
}

export function BotaoArquivarMusica({ id, arquivada }: { id: string; arquivada: boolean }) {
  const [estado, executar] = useActionState<EstadoForm, FormData>(arquivarMusica, {});
  return (
    <form action={executar} className="flex flex-col gap-2">
      <MensagemErro texto={estado.erro} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="arquivar" value={arquivada ? "0" : "1"} />
      <BotaoEnviar variante="secundario" textoEnviando="Salvando...">{arquivada ? "Voltar para a biblioteca" : "Arquivar música"}</BotaoEnviar>
      {!arquivada && <p className="text-[13px] text-tinta-suave">Ela sai da escolha, mas continua nos cultos em que já foi usada.</p>}
    </form>
  );
}

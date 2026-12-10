"use client";
// Confirmar ou recusar a participação, direto no item (FR-026). A recusa pede um motivo opcional.
// A resposta vale para todas as vagas da pessoa na escala e pode ser mudada até o início do evento.
//
// Os NOMES ACESSÍVEIS não mudam com o visual (RF-042): "Confirmar presença: {evento}", "Confirmado: {evento}", "Recusar: {evento}",
// "Mudar recusa: {evento}" e "Confirmar recusa: {evento}". O texto visível da recusa é "Recusar": o nome acessível precisa conter o que se vê (WCAG 2.5.3, `label-content-name-mismatch` do axe), então não usamos "Não posso".
// `sobreMarca` é a versão para o cartão de destaque do Início (fundo de marca): botão branco e botão só de contorno.
import { useActionState, useState, type ReactNode } from "react";
import { BotaoEnviar } from "@/components/Botao";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ERRO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { Icone } from "@/components/base/Icone";
import { MensagemErro } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { RespostaEscala } from "@/lib/escalas/consultas";
import { responderEscala } from "@/app/(app)/minhas-escalas/acoes";

type Props = {
  escalaId: string;
  ministerioId: string;
  /** Nome do evento, para os rótulos acessíveis ("Confirmar presença: Culto"). */
  evento: string;
  atual: RespostaEscala;
  /** `sobreMarca`: para usar dentro do cartão de destaque (o Início). */
  variante?: "padrao" | "sobreMarca";
  /** Uma terceira ação ao lado da recusa (o link "Pedir troca" do Início). Só aparece enquanto não se está escrevendo o motivo. */
  acaoExtra?: ReactNode;
};

export function BotoesResposta({ escalaId, ministerioId, evento, atual, variante = "padrao", acaoExtra }: Props) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(responderEscala, {});
  const [recusando, setRecusando] = useState(false);
  const sobreMarca = variante === "sobreMarca";

  const campos = (
    <>
      <input type="hidden" name="escala" value={escalaId} />
      <input type="hidden" name="ministerio" value={ministerioId} />
    </>
  );

  if (recusando) {
    return (
      <form action={acao} className="flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-3 text-tinta">
        {campos}
        <input type="hidden" name="resposta" value="recusado" />
        <MensagemErro texto={estado.erro} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`motivo-${escalaId}`} className={CLASSES_ROTULO}>Motivo (opcional)</label>
          <textarea id={`motivo-${escalaId}`} name="motivo" maxLength={200} rows={2}
                    aria-invalid={estado.erros?.motivo ? true : undefined}
                    aria-describedby={estado.erros?.motivo ? `motivo-${escalaId}-erro` : undefined}
                    className={`${CLASSES_CAMPO} py-3`} />
          {estado.erros?.motivo && <p id={`motivo-${escalaId}-erro`} className={CLASSES_ERRO}>{estado.erros.motivo}</p>}
        </div>
        <BotaoEnviar variante="perigo" aria-label={`Confirmar recusa: ${evento}`}>Confirmar recusa</BotaoEnviar>
        <button type="button" onClick={() => setRecusando(false)} className={classesBotao("secundario")}>Voltar</button>
      </form>
    );
  }

  const confirmado = atual === "confirmado";
  const recusado = atual === "recusado";
  return (
    <div className="flex flex-col gap-3">
      <MensagemErro texto={estado.erro} />
      {/* No Início, "Confirmar presença" ocupa a linha; nas listas de escalas ele e "Recusar" ficam lado a lado (o principal maior) e,
          num cartão estreito demais para os dois, o segundo desce para a linha de baixo em vez de espremer o texto. */}
      <div className={sobreMarca ? "flex flex-col gap-3" : "flex flex-wrap gap-3"}>
        <form action={acao} className={sobreMarca ? undefined : "flex-[2_1_10.5rem]"}>
          {campos}
          <input type="hidden" name="resposta" value="confirmado" />
          <BotaoEnviar
            variante={confirmado ? (sobreMarca ? "contornoSobreMarca" : "secundario") : sobreMarca ? "sobreMarca" : "primario"}
            aria-label={confirmado ? `Confirmado: ${evento}` : `Confirmar presença: ${evento}`}
            aria-pressed={confirmado}
            disabled={confirmado}
            className="gap-2"
          >
            {confirmado ? (
              <>
                <Icone nome="confirmar" tamanho={20} />
                Confirmado
              </>
            ) : (
              "Confirmar presença"
            )}
          </BotaoEnviar>
        </form>
        {sobreMarca ? (
          <div className={acaoExtra ? "grid grid-cols-2 gap-3" : "grid grid-cols-1"}>
            <BotaoRecusar recusado={recusado} evento={evento} sobreMarca aoToque={() => setRecusando(true)} />
            {acaoExtra}
          </div>
        ) : (
          <BotaoRecusar recusado={recusado} evento={evento} aoToque={() => setRecusando(true)} />
        )}
      </div>
    </div>
  );
}

function BotaoRecusar({ recusado, evento, sobreMarca = false, aoToque }: { recusado: boolean; evento: string; sobreMarca?: boolean; aoToque: () => void }) {
  return (
    <button type="button" onClick={aoToque} aria-label={recusado ? `Mudar recusa: ${evento}` : `Recusar: ${evento}`}
            className={`${classesBotao(sobreMarca ? "contornoSobreMarca" : "secundario")} px-3! ${sobreMarca ? "" : "flex-[1_1_6.5rem]"}`.trim()}>
      {recusado ? "Mudar recusa" : "Recusar"}
    </button>
  );
}

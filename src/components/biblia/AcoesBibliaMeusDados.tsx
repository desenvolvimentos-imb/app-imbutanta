"use client";
// Ações da seção "Bíblia" em Meus dados (feature 030, T052/T067, FR-030): retirar o consentimento (interrompe a guarda e a sincronização e
// limpa o aparelho) e apagar o que já foi guardado. Cada ação é um botão explícito, sem confirmação presumida; apagar pede confirmação própria.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { apagarDadosDaBiblia, retirarConsentimentoBiblia } from "@/app/actions/biblia-consentimento";
import { classesBotao } from "@/components/estilos-botao";
import { limparBibliaDoAparelho } from "@/lib/biblia/limpeza-local";

type Props = { aceito: boolean; temDados: boolean };

const MSG_ENTRAR = "Por segurança, só é possível apagar logo depois de entrar. Saia, entre de novo e tente outra vez.";
const MSG_FALHA = "Não foi possível concluir agora. Tente de novo.";

export function AcoesBibliaMeusDados({ aceito, temDados }: Props) {
  const roteador = useRouter();
  const [ocupado, iniciar] = useTransition();
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [confirmando, setConfirmando] = useState(false);

  const retirar = () =>
    iniciar(async () => {
      const r = await retirarConsentimentoBiblia();
      if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro });
      await limparBibliaDoAparelho();
      setAviso({ tipo: "ok", texto: "Consentimento retirado. O app não guarda mais nada seu na Bíblia. Se quiser, apague o que já foi guardado." });
      roteador.refresh();
    });

  const apagar = () =>
    iniciar(async () => {
      const r = await apagarDadosDaBiblia();
      if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro === "precisa_entrar_de_novo" ? MSG_ENTRAR : MSG_FALHA });
      await limparBibliaDoAparelho();
      setConfirmando(false);
      setAviso({ tipo: "ok", texto: "Marcações, posição de leitura e versão padrão foram apagadas." });
      roteador.refresh();
    });

  if (!aceito && !temDados) return null;
  return (
    <div className="flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4" data-testid="acoes-biblia">
      {aviso && (
        <p role={aviso.tipo === "erro" ? "alert" : "status"} className={aviso.tipo === "erro" ? "text-erro-texto" : "text-tinta"}>
          {aviso.texto}
        </p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        {aceito && (
          <button type="button" disabled={ocupado} onClick={retirar} className={classesBotao("secundario")}>
            Retirar meu consentimento
          </button>
        )}
        {temDados && !confirmando && (
          <button type="button" disabled={ocupado} onClick={() => setConfirmando(true)} className={classesBotao("secundario")}>
            Apagar o que a Bíblia guardou
          </button>
        )}
      </div>
      {confirmando && (
        <div className="flex flex-col gap-2" role="group" aria-label="Confirmar apagar dados da Bíblia">
          <p>
            Isto apaga as suas marcações, a posição de leitura e a versão padrão, em todos os aparelhos. <strong>Não dá para desfazer.</strong>
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="button" disabled={ocupado} onClick={apagar} className={classesBotao("perigo")}>
              Apagar definitivamente
            </button>
            <button type="button" disabled={ocupado} onClick={() => setConfirmando(false)} className={classesBotao("secundario")}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Central do Louvor: as opções das telas da geração automática de escalas em DOIS grupos (funcionalidade 012): "Montar a
// escala" (gerar, conferência, relatório) e "Configurar" (regras, limitações, cadastros). As telas de regras mantêm suas
// ações secundárias (histórico, importar, exportar, publicar, testar) DENTRO delas.
import { MensagemAtencao } from "@/components/MensagemErro";
import { CentralDeArea } from "@/components/padroes/CentralDeArea";

export type AtalhoDoPainel = { href: string; titulo: string; descricao: string; destaque?: boolean; selo?: string; grupo: "montar" | "configurar" };

export function PainelLouvor({ atalhos, semSexo }: { atalhos: AtalhoDoPainel[]; semSexo: number }) {
  const opcoesDo = (grupo: AtalhoDoPainel["grupo"]) =>
    atalhos.filter((a) => a.grupo === grupo).map((a) => ({ rotulo: a.titulo, descricao: a.descricao, href: a.href, selo: a.selo, destaque: a.destaque }));
  return (
    <div className="flex flex-col gap-4">
      <MensagemAtencao
        texto={
          semSexo === 0
            ? undefined
            : semSexo === 1
              ? "1 participante com aptidão vocal ou de ministro está sem sexo informado e não entrará nas vagas da composição vocal. Peça a ela que informe em Minha conta."
              : `${semSexo} participantes com aptidão vocal ou de ministro estão sem sexo informado e não entrarão nas vagas da composição vocal. Peça a elas que informem em Minha conta.`
        }
      />
      <CentralDeArea
        grupos={[
          { id: "montar", titulo: "Montar a escala", opcoes: opcoesDo("montar") },
          { id: "configurar", titulo: "Configurar", opcoes: opcoesDo("configurar") },
        ]}
      />
    </div>
  );
}

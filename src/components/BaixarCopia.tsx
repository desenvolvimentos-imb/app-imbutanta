// Bloco "Baixar uma cópia" (RF-008, RF-009, RF-016). Cada formato é um formulário comum que envia um POST para a rota de download (sem JavaScript
// obrigatório): a rota devolve o arquivo na hora, sem endereço que se possa compartilhar. O aviso de cuidado vem ANTES dos botões.
import { classesCartao } from "@/components/base/Cartao";
import { formatarDataHora } from "@/lib/meus-dados/documento";
import type { FormatoCopia } from "@/lib/meus-dados/consultas";
import { BotaoBaixar } from "./BotaoBaixar";

type Props = { ultimoDownloadEm: string | null; formatoMarcado?: FormatoCopia | null; descricaoAlerta?: string };

export function BaixarCopia({ ultimoDownloadEm, formatoMarcado }: Props) {
  return (
    <section aria-labelledby="titulo-baixar" className={`${classesCartao()} flex flex-col gap-3`}>
      <h2 id="titulo-baixar" className="text-[19px] leading-snug">
        Baixar uma cópia
      </h2>
      <p id="alerta-cuidado" className="rounded-controle border border-atencao-texto/30 bg-atencao-fundo p-3 text-base text-atencao-texto">
        O arquivo tem seus dados pessoais. Guarde-o com cuidado e não o compartilhe.
      </p>
      <BotaoBaixar formato="leitura" texto="Baixar para ler e imprimir (arquivo .html)" marcado={formatoMarcado === "leitura"} />
      <BotaoBaixar formato="estruturado" texto="Baixar para levar a outro serviço (arquivo .json)" marcado={formatoMarcado === "estruturado"} />
      <p className="text-base text-tinta-suave">
        Para imprimir: abra o arquivo no navegador e use Imprimir (você também pode salvar como PDF).
      </p>
      <p className="text-base text-tinta-suave">
        {ultimoDownloadEm ? `Último download: ${formatarDataHora(ultimoDownloadEm)}` : "Você ainda não baixou uma cópia."}
      </p>
    </section>
  );
}

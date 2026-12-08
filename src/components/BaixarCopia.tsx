// Bloco "Baixar uma cópia" (RF-008, RF-009, RF-016). Cada formato é um formulário comum que envia um POST para a rota de download (sem JavaScript
// obrigatório): a rota devolve o arquivo na hora, sem endereço que se possa compartilhar. O aviso de cuidado vem ANTES dos botões.
import { formatarDataHora } from "@/lib/meus-dados/documento";
import type { FormatoCopia } from "@/lib/meus-dados/consultas";
import { BotaoBaixar } from "./BotaoBaixar";

type Props = { ultimoDownloadEm: string | null; formatoMarcado?: FormatoCopia | null; descricaoAviso?: string };

export function BaixarCopia({ ultimoDownloadEm, formatoMarcado }: Props) {
  return (
    <section aria-labelledby="titulo-baixar" className="flex flex-col gap-3 rounded-lg border border-slate-300 p-4">
      <h2 id="titulo-baixar" className="text-xl font-semibold">
        Baixar uma cópia
      </h2>
      <p id="aviso-cuidado" className="rounded-lg border border-amber-700 bg-amber-50 p-3 text-base text-amber-950">
        O arquivo tem seus dados pessoais. Guarde-o com cuidado e não o compartilhe.
      </p>
      <BotaoBaixar formato="leitura" texto="Baixar para ler e imprimir (arquivo .html)" marcado={formatoMarcado === "leitura"} />
      <BotaoBaixar formato="estruturado" texto="Baixar para levar a outro serviço (arquivo .json)" marcado={formatoMarcado === "estruturado"} />
      <p className="text-base text-slate-800">
        Para imprimir: abra o arquivo no navegador e use Imprimir (você também pode salvar como PDF).
      </p>
      <p className="text-base text-slate-800">
        {ultimoDownloadEm ? `Último download: ${formatarDataHora(ultimoDownloadEm)}` : "Você ainda não baixou uma cópia."}
      </p>
    </section>
  );
}

// Molde das telas "logado, mas sem acesso a conteúdo" (aguardando, recusado, acesso removido).
import { PaginaDeEntrada } from "./padroes/PaginaDeEntrada";
import { BotaoSair } from "./BotaoSair";
import { ExcluirConta } from "./ExcluirConta";

export function TelaSituacao({ titulo, children, rodape }: { titulo: string; children: React.ReactNode; rodape?: React.ReactNode }) {
  return (
    <PaginaDeEntrada>
      <h1 className="text-2xl font-bold">{titulo}</h1>
      <div className="flex flex-col gap-3 text-lg">{children}</div>
      {rodape}
      <BotaoSair />
      {/* Direito da LGPD: vale em qualquer situação da conta. */}
      <ExcluirConta />
    </PaginaDeEntrada>
  );
}

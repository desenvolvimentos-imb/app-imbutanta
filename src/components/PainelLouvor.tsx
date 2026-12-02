// Painel do Louvor: ponto de entrada único das telas da geração automática de escalas (celular:
// atalhos grandes, um por linha). Os atalhos entram conforme as telas existem.
import Link from "next/link";
import { classesBotao } from "@/components/estilos-botao";

export type AtalhoDoPainel = { href: string; titulo: string; descricao: string; destaque?: boolean; selo?: string };

export function PainelLouvor({ atalhos, semSexo }: { atalhos: AtalhoDoPainel[]; semSexo: number }) {
  return (
    <div className="flex flex-col gap-4">
      {semSexo > 0 && (
        <p role="status" className="rounded-lg border border-orange-800 bg-orange-50 p-3 text-base text-orange-950">
          {semSexo === 1
            ? "1 participante com aptidão vocal ou de ministro está sem sexo informado e não entrará nas vagas da composição vocal."
            : `${semSexo} participantes com aptidão vocal ou de ministro estão sem sexo informado e não entrarão nas vagas da composição vocal.`}
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {atalhos.map((a) => (
          <li key={a.href}>
            <Link href={a.href} className={`${classesBotao(a.destaque ? "primario" : "secundario")} !h-auto flex-col items-start !py-3`}>
              <span className="flex flex-wrap items-center gap-2">
                {a.titulo}
                {a.selo && <span className="rounded border border-blue-900 bg-blue-50 px-2 py-0.5 text-sm font-semibold text-blue-950"><span aria-hidden="true">✎ </span>{a.selo}</span>}
              </span>
              <span className="text-sm font-normal opacity-90">{a.descricao}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

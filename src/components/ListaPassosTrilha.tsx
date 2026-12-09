// Os passos de uma trilha, na ordem (feature 019, RF-014): número, título do estudo (link), a marca "Concluído" (texto + símbolo) e a observação do passo.
// Serve à leitura, à prévia e à gestão. Na gestão, o passo cujo estudo não está publicado aparece marcado como indisponível (RF-012), sem link.
import Link from "next/link";
import { MarcaConcluido } from "@/components/MarcaConcluido";

export type PassoParaLista = {
  estudo_id: string;
  titulo: string;
  observacao: string | null;
  concluido_em?: string | null;
  /** Só na gestão: a situação do estudo. Qualquer valor diferente de "publicado" marca o passo como indisponível. */
  situacao_estudo?: string;
};

const MOTIVO: Record<string, string> = {
  rascunho: "o estudo voltou a rascunho",
  arquivado: "o estudo está arquivado",
  indisponivel: "você não pode ler este estudo",
};

export function ListaPassosTrilha({ passos, proximoId = null }: { passos: PassoParaLista[]; /** O passo do botão "Continuar": ganha o texto "Próximo". */ proximoId?: string | null }) {
  return (
    <ol aria-label="Passos da trilha" className="flex flex-col gap-3" data-testid="passos-trilha">
      {passos.map((p, i) => {
        const indisponivel = p.situacao_estudo !== undefined && p.situacao_estudo !== "publicado";
        return (
          <li key={p.estudo_id} className="flex gap-3 rounded-lg border border-slate-300 p-3" data-testid="passo-trilha">
            <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-blue-900 text-base font-bold text-blue-950">
              {i + 1}
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              {indisponivel ? (
                <p className="break-words text-lg font-semibold text-slate-700">
                  <span className="sr-only">Passo {i + 1}: </span>
                  {p.titulo}
                </p>
              ) : (
                <Link href={`/estudos/${p.estudo_id}`} className="break-words text-lg font-semibold text-blue-900 underline focus:outline-3 focus:outline-offset-2 focus:outline-blue-700">
                  <span className="sr-only">Passo {i + 1}: </span>
                  {p.titulo}
                </Link>
              )}
              {indisponivel && (
                <p className="w-fit rounded border border-amber-800 bg-amber-50 px-2 py-0.5 text-sm font-semibold text-amber-950" data-testid="passo-indisponivel">
                  <span aria-hidden="true">⚠ </span>Indisponível agora: {MOTIVO[p.situacao_estudo ?? ""] ?? "o estudo não está publicado"}
                </p>
              )}
              {!indisponivel && p.concluido_em && <MarcaConcluido />}
              {proximoId === p.estudo_id && !p.concluido_em && (
                <span className="w-fit rounded border border-blue-900 bg-blue-50 px-2 py-0.5 text-sm font-semibold text-blue-950">Próximo passo</span>
              )}
              {p.observacao && <p className="break-words text-base text-slate-800">{p.observacao}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

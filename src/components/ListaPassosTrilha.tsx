// Os passos de uma trilha, na ordem (feature 019, RF-014): número, título do estudo (link), a marca "Concluído" (texto + símbolo) e a observação do passo.
// Serve à leitura, à prévia e à gestão. Na gestão, o passo cujo estudo não está publicado aparece marcado como indisponível (RF-012), sem link.
import { TextoCampo } from "@/components/biblia/TextoCampo";
import Link from "next/link";
import { Etiqueta } from "@/components/base/Etiqueta";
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
          <li key={p.estudo_id} className="flex gap-3 rounded-cartao border border-borda bg-superficie p-4" data-testid="passo-trilha">
            <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-marca-clara text-base font-bold text-marca">
              {i + 1}
            </span>
            <div className="flex min-w-0 flex-col gap-1.5">
              {indisponivel ? (
                <p className="break-words text-[17px] font-extrabold leading-snug text-tinta-suave">
                  <span className="sr-only">Passo {i + 1}: </span>
                  {p.titulo}
                </p>
              ) : (
                <Link
                  href={`/estudos/${p.estudo_id}`}
                  className="break-words rounded-sm text-[17px] font-extrabold leading-snug text-marca underline underline-offset-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca"
                >
                  <span className="sr-only">Passo {i + 1}: </span>
                  {p.titulo}
                </Link>
              )}
              {indisponivel && (
                <p className="w-fit" data-testid="passo-indisponivel">
                  <Etiqueta tom="atencao" icone="alerta">
                    Indisponível agora: {MOTIVO[p.situacao_estudo ?? ""] ?? "o estudo não está publicado"}
                  </Etiqueta>
                </p>
              )}
              {!indisponivel && p.concluido_em && <MarcaConcluido />}
              {proximoId === p.estudo_id && !p.concluido_em && (
                <span className="w-fit">
                  <Etiqueta tom="neutra">Próximo passo</Etiqueta>
                </span>
              )}
              {p.observacao && <p className="break-words text-[15px] leading-5 text-tinta-suave"><TextoCampo texto={p.observacao} /></p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

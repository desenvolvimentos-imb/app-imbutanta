// Central de uma área (ministério, Louvor): opções em poucos grupos nomeados, cada grupo uma grade de cartões. Só recebe as
// opções que a pessoa PODE usar (quem decide isso é a tela, com as mesmas regras de sempre). Máximo de 7 opções no mesmo nível.
import Link from "next/link";
import { GradeDeCartoes } from "./GradeDeCartoes";

export type OpcaoDaCentral = { rotulo: string; descricao?: string; href: string; selo?: string; destaque?: boolean };
export type GrupoDaCentral = { id: string; titulo: string; opcoes: OpcaoDaCentral[] };

export function CentralDeArea({ grupos }: { grupos: GrupoDaCentral[] }) {
  return (
    <div className="flex flex-col gap-6">
      {grupos
        .filter((g) => g.opcoes.length > 0)
        .map((g) => (
          <section key={g.id} aria-labelledby={`grupo-${g.id}`} className="flex flex-col gap-3">
            <h2 id={`grupo-${g.id}`} className="text-lg font-semibold">
              {g.titulo}
            </h2>
            <GradeDeCartoes>
              {g.opcoes.map((o) => (
                <li key={o.href}>
                  <Link
                    href={o.href}
                    className={`flex h-full min-h-14 flex-col justify-center gap-1 rounded-lg border-2 border-blue-900 px-4 py-3 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 ${
                      o.destaque ? "bg-blue-900 text-white hover:bg-blue-800" : "text-blue-900 hover:bg-blue-50"
                    }`}
                  >
                    <span className="flex flex-wrap items-center gap-2 text-lg font-semibold">
                      {o.rotulo}
                      {o.selo && <span className="rounded border border-current px-2 text-sm">{o.selo}</span>}
                    </span>
                    {o.descricao && <span className={`text-base ${o.destaque ? "text-blue-50" : "text-slate-800"}`}>{o.descricao}</span>}
                  </Link>
                </li>
              ))}
            </GradeDeCartoes>
          </section>
        ))}
    </div>
  );
}

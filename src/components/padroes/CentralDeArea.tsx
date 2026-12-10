// Central de uma área (ministério, Louvor): opções em poucos grupos nomeados, cada grupo uma LISTA DENTRO DE UM CARTÃO, com título,
// descrição curta, contador e seta. Só recebe as opções que a pessoa PODE usar (quem decide isso é a tela, com as mesmas regras de
// sempre). Máximo de 7 opções no mesmo nível. Em tela larga os grupos ficam lado a lado.
import Link from "next/link";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";

export type OpcaoDaCentral = { rotulo: string; descricao?: string; href: string; selo?: string; destaque?: boolean };
export type GrupoDaCentral = { id: string; titulo: string; opcoes: OpcaoDaCentral[] };

export function CentralDeArea({ grupos }: { grupos: GrupoDaCentral[] }) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
      {grupos
        .filter((g) => g.opcoes.length > 0)
        .map((g) => (
          <section key={g.id} aria-labelledby={`grupo-${g.id}`} className="flex flex-col gap-2">
            <h2 id={`grupo-${g.id}`} className="px-1 font-corpo text-xs font-extrabold uppercase tracking-[0.08em] text-tinta-suave">
              {g.titulo}
            </h2>
            <ul className="overflow-hidden rounded-cartao border border-borda bg-superficie">
              {g.opcoes.map((o, i) => (
                <li key={o.href} className={i > 0 ? "border-t border-linha-suave" : ""}>
                  <Link
                    href={o.href}
                    className={`flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-marca ${
                      o.destaque ? "bg-marca-clara" : ""
                    }`}
                  >
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-base font-bold text-tinta">{o.rotulo}</span>
                      {o.descricao && <span className="text-sm text-tinta-suave">{o.descricao}</span>}
                    </span>
                    {o.selo && <Etiqueta tom="atencao">{o.selo}</Etiqueta>}
                    <Icone nome="seta" tamanho={20} className="text-tinta-suave" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
    </div>
  );
}

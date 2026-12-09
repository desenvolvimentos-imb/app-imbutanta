// O aviso discreto na página do estudo (feature 019, RF-016): "Faz parte da trilha X (passo 3 de 6)" com o link para o próximo passo. Se o estudo está em
// várias trilhas, lista todas. Nunca esconde o conteúdo do estudo: é só uma nota acima dele. O banco só devolve trilhas que a pessoa lê e passos disponíveis.
import Link from "next/link";
import type { TrilhaDoEstudo } from "@/lib/trilhas/consultas";

export function AvisoTrilhas({ trilhas }: { trilhas: TrilhaDoEstudo[] }) {
  if (trilhas.length === 0) return null;
  return (
    <aside aria-label="Trilhas deste estudo" className="flex flex-col gap-2 rounded-lg border border-blue-900 bg-blue-50 p-3 text-base text-blue-950" data-testid="aviso-trilhas">
      <ul className="flex flex-col gap-2">
        {trilhas.map((t) => (
          <li key={t.trilha_id} className="flex flex-col gap-1">
            <span>
              Faz parte da trilha{" "}
              <Link href={`/estudos/trilhas/${t.trilha_id}`} className="font-semibold underline focus:outline-3 focus:outline-offset-2 focus:outline-blue-700">
                {t.nome}
              </Link>{" "}
              (passo {t.posicao} de {t.disponiveis}).
            </span>
            {t.proximo_id && t.proximo_titulo ? (
              <Link href={`/estudos/${t.proximo_id}`} className="w-fit break-words font-semibold underline focus:outline-3 focus:outline-offset-2 focus:outline-blue-700">
                Próximo passo: {t.proximo_titulo}
              </Link>
            ) : (
              <Link href={`/estudos/trilhas/${t.trilha_id}`} className="w-fit font-semibold underline focus:outline-3 focus:outline-offset-2 focus:outline-blue-700">
                Este é o último passo. Ver a trilha
              </Link>
            )}
          </li>
        ))}
      </ul>
    </aside>
  );
}

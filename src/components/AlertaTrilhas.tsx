// O aviso discreto na página do estudo (feature 019, RF-016): "Faz parte da trilha X (passo 3 de 6)" com o link para o próximo passo. Se o estudo está em
// várias trilhas, lista todas. Nunca esconde o conteúdo do estudo: é só uma nota acima dele. O banco só devolve trilhas que a pessoa lê e passos disponíveis.
// Visual de destaque suave (021): fundo `marca-clara`, como o "Para pensar" da leitura.
import Link from "next/link";
import type { TrilhaDoEstudo } from "@/lib/trilhas/consultas";

const LINK =
  "break-words rounded-sm font-bold underline underline-offset-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca";

export function AlertaTrilhas({ trilhas }: { trilhas: TrilhaDoEstudo[] }) {
  if (trilhas.length === 0) return null;
  return (
    <aside aria-label="Trilhas deste estudo" className="flex flex-col gap-2 rounded-cartao bg-marca-clara px-4 py-3.5 text-base text-marca" data-testid="alerta-trilhas">
      <ul className="flex flex-col gap-3">
        {trilhas.map((t) => (
          <li key={t.trilha_id} className="flex flex-col gap-1">
            <span>
              Faz parte da trilha{" "}
              <Link href={`/estudos/trilhas/${t.trilha_id}`} className={LINK}>
                {t.nome}
              </Link>{" "}
              (passo {t.posicao} de {t.disponiveis}).
            </span>
            {t.proximo_id && t.proximo_titulo ? (
              <Link href={`/estudos/${t.proximo_id}`} className={`w-fit ${LINK}`}>
                Próximo passo: {t.proximo_titulo}
              </Link>
            ) : (
              <Link href={`/estudos/trilhas/${t.trilha_id}`} className={`w-fit ${LINK}`}>
                Este é o último passo. Ver a trilha
              </Link>
            )}
          </li>
        ))}
      </ul>
    </aside>
  );
}

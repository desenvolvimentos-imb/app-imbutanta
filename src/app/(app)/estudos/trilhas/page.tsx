import type { Metadata } from "next";
import { ItemTrilha } from "@/components/ItemTrilha";
import { MensagemErro } from "@/components/MensagemErro";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";
import { exigirAcesso } from "@/lib/auth/sessao";
import { ErroConsultaTrilhas, listarTrilhasDoLeitor, type TrilhaLista } from "@/lib/trilhas/consultas";

export const metadata: Metadata = { title: "Trilhas" };

// Trilhas de estudo (feature 019, RF-013): as trilhas PUBLICADAS que a pessoa pode ler, com o progresso dela. QUEM pode ler cada uma é decidido pelo banco;
// esta tela só lista o que ele devolve. O progresso é só da própria pessoa e vem das conclusões de estudos (017).
export default async function PaginaTrilhas() {
  await exigirAcesso("/estudos");
  let trilhas: TrilhaLista[] = [];
  let falhou = false;
  try {
    trilhas = await listarTrilhasDoLeitor();
  } catch (e) {
    if (!(e instanceof ErroConsultaTrilhas)) throw e;
    falhou = true;
  }
  return (
    <>
      <h1 className="text-2xl font-bold">Trilhas</h1>
      <p className="max-w-prose text-base text-slate-800">
        Uma trilha é um caminho sugerido de estudos: mostra por onde começar e o que vem depois. A ordem é só uma sugestão, nada fica trancado, e o seu progresso é visto
        só por você.
      </p>
      <MensagemErro texto={falhou ? "Não foi possível carregar as trilhas agora. Tente de novo em instantes." : undefined} />
      {!falhou &&
        (trilhas.length === 0 ? (
          <p className="rounded-lg bg-slate-100 p-4 text-lg text-slate-800" data-testid="sem-trilhas">
            Ainda não há trilhas para você. Quando a igreja ou o seu ministério publicarem uma, ela aparece aqui.
          </p>
        ) : (
          <GradeDeCartoes rotulo="Trilhas de estudo">
            {trilhas.map((t) => (
              <li key={t.id}>
                <ItemTrilha item={t} />
              </li>
            ))}
          </GradeDeCartoes>
        ))}
    </>
  );
}

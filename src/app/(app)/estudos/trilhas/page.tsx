import type { Metadata } from "next";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { ItemTrilha } from "@/components/ItemTrilha";
import { MensagemErro } from "@/components/MensagemErro";
import { RodapeDaArea } from "@/components/RodapeDaArea";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";
import { exigirAcesso } from "@/lib/auth/sessao";
import { ErroConsultaTrilhas, listarTrilhasDoLeitor, type TrilhaLista } from "@/lib/trilhas/consultas";

export const metadata: Metadata = { title: "Trilhas" };

// Trilhas de estudo (feature 019, RF-013): as trilhas PUBLICADAS que a pessoa pode ler, com o progresso dela. QUEM pode ler cada uma é decidido pelo banco;
// esta tela só lista o que ele devolve. O progresso é só da própria pessoa e vem das conclusões de estudos (017).
export default async function PaginaTrilhas() {
  const perfil = await exigirAcesso("/estudos");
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
      <h1 className="text-[28px] leading-tight">Trilhas</h1>
      <MensagemErro texto={falhou ? "Não foi possível carregar as trilhas agora. Tente de novo em instantes." : undefined} />
      {!falhou &&
        (trilhas.length === 0 ? (
          <div data-testid="sem-trilhas">
            <EstadoVazio
              icone="livro"
              titulo="Ainda não há trilhas para você."
              texto="Quando a igreja ou o seu ministério publicarem uma, ela aparece aqui."
            />
          </div>
        ) : (
          <GradeDeCartoes rotulo="Trilhas de estudo">
            {trilhas.map((t) => (
              <li key={t.id}>
                <ItemTrilha item={t} />
              </li>
            ))}
          </GradeDeCartoes>
        ))}
      <p className="max-w-prose text-base text-tinta-suave">
        Uma trilha é um caminho sugerido de estudos: mostra por onde começar e o que vem depois. A ordem é só uma sugestão, nada fica trancado, e o seu progresso é visto
        só por você.
      </p>
      <RodapeDaArea area="estudos" rota="/estudos/trilhas" contexto={{ papel: perfil.papel, lidera: perfil.lidera }} />
    </>
  );
}

// A trilha COMO O LEITOR A VÊ (feature 019, RF-006, RF-014 a RF-019, RF-033): nome, descrição, passos na ordem, "Continuar", progresso e, ao fim, "Trilha concluída".
// É a MESMA tela para a leitura e para a prévia da gestão, para quem gerencia ver exatamente o que será lido. No computador, o progresso fica numa coluna ao
// lado da lista de passos (visíveis juntos), sem esticar as linhas. O "Continuar" fica na coluna (e não numa barra fixa) porque a prévia usa esta mesma tela.
import { TextoCampo } from "@/components/biblia/TextoCampo";
import Link from "next/link";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { classesBotao } from "@/components/estilos-botao";
import { ListaPassosTrilha } from "@/components/ListaPassosTrilha";
import { ProgressoTrilha } from "@/components/ProgressoTrilha";
import { LeituraComLateral } from "@/components/padroes/LeituraComLateral";
import type { PassoDoLeitor } from "@/lib/trilhas/consultas";
import { primeiroPassoPendente, textoTrilha } from "@/lib/trilhas/texto";

export function LeituraTrilha({ nome, descricao, passos }: { nome: string; descricao: string; passos: PassoDoLeitor[] }) {
  const concluidos = passos.filter((p) => p.concluido_em).length;
  const proximo = primeiroPassoPendente(passos);
  const t = textoTrilha({ disponiveis: passos.length, concluidos });
  return (
    <LeituraComLateral
      lateral={
        <div className="flex flex-col gap-3 lg:sticky lg:top-4">
          <ProgressoTrilha disponiveis={passos.length} concluidos={concluidos} />
          {proximo && (
            <Link href={`/estudos/${proximo.estudo_id}`} data-testid="continuar-trilha" className={`${classesBotao("primario")} py-2 text-center`}>
              <span className="break-words">Continuar: {proximo.titulo}</span>
            </Link>
          )}
        </div>
      }
    >
      <header className="flex flex-col gap-2">
        <h1 className="break-words text-[28px] leading-tight text-tinta"><TextoCampo texto={nome} /></h1>
        {descricao && <p className="break-words text-base text-tinta-suave"><TextoCampo texto={descricao} /></p>}
      </header>
      {t.situacao === "sem_passos" ? (
        <div data-testid="trilha-sem-passos">
          <EstadoVazio icone="livro" titulo={t.acolhimento} />
        </div>
      ) : (
        <ListaPassosTrilha passos={passos} proximoId={proximo?.estudo_id ?? null} />
      )}
    </LeituraComLateral>
  );
}

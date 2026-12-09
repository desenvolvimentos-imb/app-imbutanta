// A trilha COMO O LEITOR A VÊ (feature 019, RF-006, RF-014 a RF-019, RF-033): nome, descrição, passos na ordem, "Continuar", progresso e, ao fim, "Trilha concluída".
// É a MESMA tela para a leitura e para a prévia da gestão, para quem gerencia ver exatamente o que será lido. No computador, o progresso fica numa coluna ao
// lado da lista de passos (visíveis juntos), sem esticar as linhas.
import Link from "next/link";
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
            <Link
              href={`/estudos/${proximo.estudo_id}`}
              data-testid="continuar-trilha"
              className="inline-flex min-h-12 items-center justify-center rounded-lg bg-blue-900 px-4 text-base font-semibold text-white hover:bg-blue-950 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
            >
              <span className="break-words">Continuar: {proximo.titulo}</span>
            </Link>
          )}
        </div>
      }
    >
      <h1 className="break-words text-2xl font-bold text-blue-950">{nome}</h1>
      {descricao && <p className="break-words text-base text-slate-800">{descricao}</p>}
      {t.situacao === "sem_passos" ? (
        <p className="rounded-lg bg-slate-100 p-4 text-lg text-slate-800" data-testid="trilha-sem-passos">
          {t.acolhimento}
        </p>
      ) : (
        <ListaPassosTrilha passos={passos} proximoId={proximo?.estudo_id ?? null} />
      )}
    </LeituraComLateral>
  );
}

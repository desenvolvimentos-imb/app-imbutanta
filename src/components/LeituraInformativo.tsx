// O informativo completo, como os leitores veem: escopo, título, datas, texto formatado e imagem. É a
// MESMA tela para a leitura e para "Visualizar" da gestão, para o autor ver exatamente o que será lido.
import { LeituraComLateral } from "@/components/padroes/LeituraComLateral";
import { SelosInformativo } from "@/components/SelosInformativo";
import { TextoInformativo } from "@/components/TextoInformativo";
import { formatarDataInformativo } from "@/lib/informativos/datas";

export function LeituraInformativo({
  id,
  titulo,
  texto,
  ministerioNome,
  fixado,
  publicadoEm,
  editadoEm,
  imagemAlt,
  imagemVersao,
}: {
  id: string;
  titulo: string;
  texto: string;
  ministerioNome: string | null;
  fixado: boolean;
  publicadoEm: string | null;
  editadoEm: string | null;
  imagemAlt: string | null;
  imagemVersao: string | null;
}) {
  const v = imagemVersao ? `&v=${encodeURIComponent(imagemVersao)}` : "";
  return (
    <article>
      <LeituraComLateral
        lateral={
          <div className="flex flex-col gap-2">
            <SelosInformativo ministerioNome={ministerioNome} fixado={fixado} />
            <p className="text-sm text-slate-700">
              {publicadoEm
                ? `Publicado em ${formatarDataInformativo(publicadoEm)}`
                : "Ainda não publicado"}
              {editadoEm && (
                <> · Editado em {formatarDataInformativo(editadoEm)}</>
              )}
            </p>
          </div>
        }
      >
        <h1 className="break-words text-2xl font-bold text-blue-950">
          {titulo}
        </h1>
        {imagemAlt && (
          // eslint-disable-next-line @next/next/no-img-element -- imagem protegida por sessão, servida pela rota autenticada
          <img
            src={`/informativos/${id}/imagem?t=leitura${v}`}
            alt={imagemAlt}
            className="h-auto max-h-[28rem] w-full rounded border border-slate-300 object-contain"
          />
        )}
        <TextoInformativo texto={texto} />
      </LeituraComLateral>
    </article>
  );
}

// O informativo completo, como os leitores veem: escopo, título, datas, texto formatado e imagem (021: rótulo, título e
// meta no alto, como na leitura de estudo; o Voltar é do casco). É a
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
      <LeituraComLateral>
        <header className="flex flex-col gap-2">
          <SelosInformativo ministerioNome={ministerioNome} fixado={fixado} />
          <h1 className="break-words text-[28px] leading-tight text-tinta">{titulo}</h1>
          <p className="text-sm text-tinta-suave">
            {publicadoEm ? `Publicado em ${formatarDataInformativo(publicadoEm)}` : "Ainda não publicado"}
            {editadoEm && <> · Editado em {formatarDataInformativo(editadoEm)}</>}
          </p>
        </header>
        {imagemAlt && (
          // eslint-disable-next-line @next/next/no-img-element -- imagem protegida por sessão, servida pela rota autenticada
          <img
            src={`/informativos/${id}/imagem?t=leitura${v}`}
            alt={imagemAlt}
            className="h-auto max-h-[28rem] w-full rounded-cartao border border-borda bg-superficie object-contain"
          />
        )}
        <TextoInformativo texto={texto} />
      </LeituraComLateral>
    </article>
  );
}

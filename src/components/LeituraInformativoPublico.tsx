// O informativo completo para o visitante: título, datas, imagem com a descrição, texto formatado. Sem selos,
// autor, ministério nem nada de membros.
import Link from "next/link";
import { TextoInformativo } from "@/components/TextoInformativo";
import { formatarDataInformativo } from "@/lib/informativos/datas";
import type { InformativoPublico } from "@/lib/informativos/publicas";
import { caminhoImagemPublica, CAMINHO_PUBLICO } from "@/lib/informativos/url-publica";

export function LeituraInformativoPublico({ informativo: i }: { informativo: InformativoPublico }) {
  return (
    <article className="flex max-w-prose flex-col gap-4">
      <header className="flex flex-col gap-2">
        <h1 className="break-words text-2xl font-bold text-blue-950">{i.titulo}</h1>
        <p className="text-sm text-slate-700">
          Publicado em {formatarDataInformativo(i.publicado_em)}
          {i.editado_em && <> · Editado em {formatarDataInformativo(i.editado_em)}</>}
        </p>
      </header>
      {i.imagem_alt && (
        // eslint-disable-next-line @next/next/no-img-element -- imagem pública servida pela rota própria, com cache HTTP
        <img
          src={caminhoImagemPublica(i.id, "leitura", i.imagem_versao)}
          alt={i.imagem_alt}
          className="h-auto max-h-[28rem] w-full rounded border border-slate-300 object-contain"
        />
      )}
      <TextoInformativo texto={i.texto} />
      <Link
        href={CAMINHO_PUBLICO}
        className="min-h-12 content-center font-medium text-blue-900 underline focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
      >
        Ver todos os informativos públicos
      </Link>
    </article>
  );
}

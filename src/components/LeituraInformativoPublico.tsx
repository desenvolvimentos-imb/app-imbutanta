// O informativo completo para o visitante: título, datas, imagem com a descrição, texto formatado. Sem selos,
// autor, ministério nem nada de membros. Mesma leitura dos membros (título de 28 px, texto de 17 px), com o link
// de volta à lista pública como botão no fim.
import Link from "next/link";
import { classesBotao } from "@/components/estilos-botao";
import { TextoInformativo } from "@/components/TextoInformativo";
import { formatarDataInformativo } from "@/lib/informativos/datas";
import type { InformativoPublico } from "@/lib/informativos/publicas";
import { caminhoImagemPublica, CAMINHO_PUBLICO } from "@/lib/informativos/url-publica";

export function LeituraInformativoPublico({ informativo: i }: { informativo: InformativoPublico }) {
  return (
    <article className="flex max-w-prose flex-col gap-4">
      <header className="flex flex-col gap-2">
        <h1 className="break-words text-[28px] leading-tight text-tinta">{i.titulo}</h1>
        <p className="text-sm text-tinta-suave">
          Publicado em {formatarDataInformativo(i.publicado_em)}
          {i.editado_em && <> · Editado em {formatarDataInformativo(i.editado_em)}</>}
        </p>
      </header>
      {i.imagem_alt && (
        // eslint-disable-next-line @next/next/no-img-element -- imagem pública servida pela rota própria, com cache HTTP
        <img
          src={caminhoImagemPublica(i.id, "leitura", i.imagem_versao)}
          alt={i.imagem_alt}
          className="h-auto max-h-[28rem] w-full rounded-cartao border border-borda bg-superficie object-contain"
        />
      )}
      <TextoInformativo texto={i.texto} />
      <Link href={CAMINHO_PUBLICO} className={`${classesBotao("secundario")} mt-2 sm:!w-auto sm:self-start sm:px-8`}>
        Ver todos os informativos públicos
      </Link>
    </article>
  );
}

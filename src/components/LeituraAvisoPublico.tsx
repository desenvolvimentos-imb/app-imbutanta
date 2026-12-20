// O aviso completo para o visitante: título, datas, imagem com a descrição, texto formatado. Sem selos,
// autor, ministério nem nada de membros. Mesma leitura dos membros (título de 28 px, texto de 17 px), com o link
// de volta à lista pública como botão no fim.
import { TextoCampo } from "@/components/biblia/TextoCampo";
import Link from "next/link";
import { classesBotao } from "@/components/estilos-botao";
import { TextoAviso } from "@/components/TextoAviso";
import { criarCatalogo } from "@/lib/biblia/catalogo";
import { formatarDataAviso } from "@/lib/avisos/datas";
import type { AvisoPublico } from "@/lib/avisos/publicas";
import { caminhoImagemPublica, CAMINHO_PUBLICO } from "@/lib/avisos/url-publica";

// T070 (ADR 0043): quem não está logado não acessa o texto da Bíblia; em páginas públicas a referência fica como texto comum, sem link.
const SEM_BIBLIA = criarCatalogo([]);

export function LeituraAvisoPublico({ aviso: i }: { aviso: AvisoPublico }) {
  return (
    <article className="flex max-w-prose flex-col gap-4">
      <header className="flex flex-col gap-2">
        <h1 className="break-words text-[28px] leading-tight text-tinta"><TextoCampo texto={i.titulo} catalogo={SEM_BIBLIA} /></h1>
        <p className="text-sm text-tinta-suave">
          Publicado em {formatarDataAviso(i.publicado_em)}
          {i.editado_em && <> · Editado em {formatarDataAviso(i.editado_em)}</>}
        </p>
      </header>
      {i.imagem_alt && (
        // eslint-disable-next-line @next/next/no-img-element -- imagem pública servida pela rota própria, com cache HTTP
        <img
          src={caminhoImagemPublica(i.id, "leitura", i.imagem_versao)}
          alt={i.imagem_alt}
          className="moldura-de-foto h-auto max-h-[28rem] w-full rounded-cartao border border-borda bg-superficie object-contain"
        />
      )}
      <TextoAviso texto={i.texto} catalogo={SEM_BIBLIA} />
      <Link href={CAMINHO_PUBLICO} className={`${classesBotao("secundario")} mt-2 sm:!w-auto sm:self-start sm:px-8`}>
        Ver todos os avisos públicos
      </Link>
    </article>
  );
}

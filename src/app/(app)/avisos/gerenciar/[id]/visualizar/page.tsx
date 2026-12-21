import type { Metadata } from "next";
import Link from "next/link";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";
import { AvisoNaoEncontrado } from "@/components/AvisoNaoEncontrado";
import { ItemAviso } from "@/components/ItemAviso";
import { LeituraAviso } from "@/components/LeituraAviso";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerParaGestao, type ItemDaLista } from "@/lib/avisos/consultas";
import { diaEmSaoPaulo } from "@/lib/avisos/datas";
import { validarId } from "@/lib/avisos/validacao";
import { ReferenciasDoAviso } from "@/components/biblia/ReferenciasDoAviso";
import { filtrarAnotacoes, lerAnotacoes } from "@/lib/biblia/anotacoes";
import { catalogoPublicado } from "@/lib/biblia/publicado";
import { detectarReferencias } from "@/lib/biblia/referencias";

export const metadata: Metadata = { title: "Visualizar aviso" };

const MS_POR_DIA = 24 * 60 * 60 * 1000;

/** "Novo" = publicado há 7 dias ou menos, pelo dia em São Paulo (a mesma regra da visão do banco). */
function ehNovo(publicadoEm: string | null): boolean {
  if (!publicadoEm) return false;
  const dias = (Date.parse(diaEmSaoPaulo(new Date())) - Date.parse(diaEmSaoPaulo(publicadoEm))) / MS_POR_DIA;
  return dias <= 7;
}

// Como os leitores veem: o item da lista e a leitura completa, com os MESMOS componentes. Lê pela função de
// gestão, que serve também rascunhos, e nunca publica nada.
export default async function PaginaVisualizarAviso({ params }: { params: Promise<{ id: string }> }) {
  await exigirAcesso("/avisos/gerenciar");
  const { id } = await params;
  const valido = validarId(id);
  const aviso = valido.ok ? await lerParaGestao(valido.valor) : null;
  if (!aviso) return <AvisoNaoEncontrado />;

  const item: ItemDaLista = {
    ...aviso,
    trecho: aviso.texto.slice(0, 400),
    novo: ehNovo(aviso.publicado_em),
  };
  // Referências que o app reconhece sozinho (e quais o autor já manteve como texto): só aqui, na visão de quem gere.
  const anotacoes = filtrarAnotacoes(aviso.texto, lerAnotacoes(aviso.referencias_biblicas));
  const referencias = detectarReferencias(aviso.texto, catalogoPublicado()).map((o) => ({
    inicio: o.inicio,
    fim: o.fim,
    texto: aviso.texto.slice(o.inicio, o.fim),
    mantidaComoTexto: anotacoes.some((a) => a.tipo === "ignorar" && a.inicio < o.fim && o.inicio < a.fim),
  }));
  const naoPublicado = aviso.situacao_efetiva !== "publicado";

  return (
    <section className="flex flex-col gap-6">
      <p
        role="status"
        className="flex items-start gap-2.5 rounded-controle border-2 border-atencao-texto bg-atencao-fundo p-3 text-base font-medium text-atencao-texto"
        data-testid="faixa-visualizacao"
      >
        <Icone nome="informacao" tamanho={22} className="mt-px" />
        <span>
          {naoPublicado
            ? "Visualização: os leitores ainda não veem este aviso."
            : "Visualização: é assim que os leitores veem este aviso."}
        </span>
      </p>
      <Link
        href={`/avisos/gerenciar/${aviso.id}`}
        className={`${classesBotao("secundario")} sm:!w-auto sm:self-start sm:px-8`}
      >
        Voltar a editar
      </Link>

      <div className="flex flex-col gap-2">
        <h2 className="text-[17px] text-tinta">Na lista</h2>
        <ItemAviso item={item} visualizacao />
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-[17px] text-tinta">Aberto</h2>
        <LeituraAviso
          id={aviso.id}
          titulo={aviso.titulo}
          texto={aviso.texto}
          ministerioNome={aviso.ministerio_nome}
          fixado={aviso.fixado && aviso.situacao_efetiva === "publicado"}
          publicadoEm={aviso.publicado_em}
          editadoEm={aviso.editado_em}
          imagemAlt={aviso.imagem_alt}
          imagemVersao={aviso.imagem_versao}
          anotacoes={lerAnotacoes(aviso.referencias_biblicas)}
        />
      </div>
      <ReferenciasDoAviso avisoId={aviso.id} referencias={referencias} />
    </section>
  );
}

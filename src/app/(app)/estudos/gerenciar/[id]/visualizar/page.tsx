import type { Metadata } from "next";
import Link from "next/link";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";
import { EstudoIndisponivel } from "@/components/EstudoIndisponivel";
import { ItemEstudo } from "@/components/ItemEstudo";
import { LeituraEstudo } from "@/components/LeituraEstudo";
import { ReferenciasDoEstudo } from "@/components/biblia/ReferenciasDoEstudo";
import { exigirAcesso } from "@/lib/auth/sessao";
import { filtrarAnotacoes, lerAnotacoes } from "@/lib/biblia/anotacoes";
import { catalogoPublicado } from "@/lib/biblia/publicado";
import { detectarReferencias } from "@/lib/biblia/referencias";
import { lerEstudoParaGestao } from "@/lib/estudos/consultas";
import { validarId } from "@/lib/estudos/validacao";

export const metadata: Metadata = { title: "Prévia do estudo" };

// Como os leitores veem: o item da lista e a leitura completa, com os MESMOS componentes. Lê pela função de gestão, que
// serve também rascunhos, e nunca publica nada.
export default async function PaginaVisualizarEstudo({ params }: { params: Promise<{ id: string }> }) {
  await exigirAcesso("/estudos/gerenciar");
  const { id } = await params;
  const valido = validarId(id);
  const dados = valido.ok ? await lerEstudoParaGestao(valido.valor) : null;
  if (!dados) return <EstudoIndisponivel />;
  const { estudo, blocos, imagens } = dados;
  const naoPublicado = estudo.situacao !== "publicado";
  // Referências que o app reconhece sozinho em cada bloco de texto (e quais o autor já manteve como texto): só na visão de quem gere.
  const catalogo = catalogoPublicado();
  const blocosComReferencias = blocos.flatMap((b, i) => {
    if (b.tipo !== "texto") return [];
    const anotacoes = filtrarAnotacoes(b.texto, lerAnotacoes(b.referencias), catalogo);
    return [
      {
        blocoId: b.id,
        numero: i + 1,
        referencias: detectarReferencias(b.texto, catalogo).map((o) => ({
          inicio: o.inicio,
          fim: o.fim,
          texto: b.texto.slice(o.inicio, o.fim),
          mantidaComoTexto: anotacoes.some((a) => a.tipo === "ignorar" && a.inicio < o.fim && o.inicio < a.fim),
        })),
      },
    ];
  });

  return (
    <section className="flex flex-col gap-6">
      <p
        role="status"
        className="flex items-start gap-2.5 rounded-controle border-2 border-atencao-texto bg-atencao-fundo p-3 text-base font-medium text-atencao-texto"
        data-testid="faixa-previa"
      >
        <Icone nome="informacao" tamanho={22} className="mt-px" />
        <span>{naoPublicado ? "Prévia: os leitores ainda não veem este estudo." : "Prévia: é assim que os leitores veem este estudo."}</span>
      </p>
      <Link
        href={`/estudos/gerenciar/${estudo.id}`}
        className={`${classesBotao("secundario")} sm:!w-auto sm:self-start sm:px-8`}
      >
        Voltar a editar
      </Link>

      <div className="flex flex-col gap-2">
        <h2 className="text-[17px] text-tinta">Na lista</h2>
        <ItemEstudo item={estudo} visualizacao />
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-[17px] text-tinta">Aberto</h2>
        <LeituraEstudo estudo={estudo} blocos={blocos} imagens={imagens} />
      </div>

      <ReferenciasDoEstudo estudoId={estudo.id} blocos={blocosComReferencias} />
    </section>
  );
}

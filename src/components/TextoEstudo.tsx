// Desenha um bloco de texto de estudo a partir da árvore de `interpretarTextoEstudo`: parágrafos, títulos (`h2`),
// negrito, itálico, listas e links. Tudo vira elemento React (o React escapa o texto); NUNCA há HTML bruto aqui,
// então nada colado no texto executa (RF-022, CS-004). Nó desconhecido nem chega aqui: o interpretador só
// produz os tipos previstos. Reaproveita o desenho dos avisos (`TextoAviso`).
import { desenharBloco } from "@/components/TextoAviso";
import type { Catalogo } from "@/lib/biblia/catalogo";
import { catalogoPublicado } from "@/lib/biblia/publicado";
import { interpretarTextoEstudo } from "@/lib/estudos/texto";

export function TextoEstudo({ texto, catalogo = catalogoPublicado() }: { texto: string; catalogo?: Catalogo }) {
  return (
    <div className="flex flex-col gap-4 text-[17px] leading-[27px] text-tinta">
      {interpretarTextoEstudo(texto).map((b, i) => desenharBloco(b, i, catalogo))}
    </div>
  );
}

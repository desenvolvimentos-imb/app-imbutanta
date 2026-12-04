// Desenha um bloco de texto de estudo a partir da árvore de `interpretarTextoEstudo`: parágrafos, títulos (`h2`),
// negrito, itálico, listas e links. Tudo vira elemento React (o React escapa o texto); NUNCA há HTML bruto aqui,
// então nada colado no texto executa (RF-022, CS-004). Nó desconhecido nem chega aqui: o interpretador só
// produz os tipos previstos. Reaproveita o desenho dos informativos (`TextoInformativo`).
import { desenharBloco } from "@/components/TextoInformativo";
import { interpretarTextoEstudo } from "@/lib/estudos/texto";

export function TextoEstudo({ texto }: { texto: string }) {
  return (
    <div className="flex flex-col gap-3 text-lg leading-relaxed text-slate-900">
      {interpretarTextoEstudo(texto).map(desenharBloco)}
    </div>
  );
}

// "Mais" nas regras (027): as ações raras (histórico, importar, exportar) num menu recolhido, para a tela de regras não virar uma pilha de links.
import Link from "next/link";
import { classesBotao } from "@/components/estilos-botao";

export function MaisDasRegras({ base, podeExportar, podeImportar }: { base: string; podeExportar: boolean; podeImportar: boolean }) {
  return (
    <details className="group">
      <summary className={`${classesBotao("link")} cursor-pointer list-none self-start [&::-webkit-details-marker]:hidden`}>Mais</summary>
      <div className="mt-1 flex flex-col items-start">
        <Link href={`${base}/historico`} className={classesBotao("link")}>Ver o histórico das versões</Link>
        {podeExportar && <Link href={`${base}/exportar`} className={classesBotao("link")}>Exportar as regras para uma IA</Link>}
        {podeImportar && <Link href={`${base}/importar`} className={classesBotao("link")}>Importar regras de uma IA</Link>}
      </div>
    </details>
  );
}

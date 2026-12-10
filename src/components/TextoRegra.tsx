// Uma regra do Louvor em texto (RF-013): o texto vem do catálogo (tipo + parâmetros + classificação, nunca
// gravado no banco). A classificação e a situação vão em etiquetas com ícone e texto (nunca só cor). Com
// `hrefEditar` aparece o link "Editar" (só com uma versão em edição aberta).
import Link from "next/link";
import { Etiqueta } from "@/components/base/Etiqueta";
import { classesBotao } from "@/components/estilos-botao";
import { descreverRegra } from "@/lib/louvor/regras";
import type { Regra, RegraDoConjunto } from "@/lib/louvor/tipos";
import { descritorOuNulo } from "@/lib/louvor/tipos-regra";
import { tituloDaRegra } from "@/lib/louvor/diferencas";

type Props = { regra: Regra | RegraDoConjunto; hrefEditar?: string };

const completa = (r: Regra | RegraDoConjunto): r is RegraDoConjunto => "ativa" in r;

export function TextoRegra({ regra, hrefEditar }: Props) {
  const obrigatoria = regra.classificacao === "obrigatoria";
  const conjunto = completa(regra) ? regra : null;
  const desativada = conjunto ? !conjunto.ativa : false;
  const d = descritorOuNulo(regra);
  return (
    <li className={`flex flex-col gap-2 rounded-cartao border border-borda p-4 ${desativada ? "bg-fundo" : "bg-superficie"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Etiqueta tom={obrigatoria ? "atencao" : "neutra"}>
          <span aria-hidden="true">{obrigatoria ? "■" : "◇"}</span>
          {obrigatoria ? "Obrigatória" : "Preferência"}
        </Etiqueta>
        {conjunto?.essencial && <Etiqueta tom="neutra" icone="cadeado">Essencial</Etiqueta>}
        {desativada && <Etiqueta tom="neutra" icone="pausa">Desativada</Etiqueta>}
        {d && <span className="text-sm font-bold text-tinta-suave">{tituloDaRegra(regra as RegraDoConjunto)}</span>}
      </div>
      <p className={`text-base ${desativada ? "text-tinta-suave" : "text-tinta"}`}>{descreverRegra(regra)}</p>
      {conjunto?.essencial && d?.essencial && <p className="text-sm text-tinta-suave"><strong>Essencial:</strong> {d.essencial.motivo}</p>}
      {conjunto?.observacao && <p className="text-sm text-tinta-suave"><strong>Observação:</strong> {conjunto.observacao}</p>}
      {hrefEditar && (
        <Link href={hrefEditar} className={`${classesBotao("link")} w-fit`}
              aria-label={`Editar regra: ${tituloDaRegra(regra as RegraDoConjunto)}`}>
          Editar
        </Link>
      )}
    </li>
  );
}

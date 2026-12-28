// As regras de uma versão, em cartões separados em obrigatórias e preferências (RF-003). Com `hrefEditar`,
// cada cartão mostra o link "Editar" (só na versão em edição). A regra que não muda nada na geração não aparece (036). Em tela larga os cartões ficam em duas colunas.
import type { RegraDoConjunto } from "@/lib/louvor/tipos";
import { apareceNaTela } from "@/lib/louvor/tipos-regra";
import { TextoRegra } from "./TextoRegra";

type Props = { regras: RegraDoConjunto[]; hrefEditar?: (codigo: string) => string };

export function ConjuntoDeRegras({ regras, hrefEditar }: Props) {
  const ordenadas = regras.filter(apareceNaTela).sort((a, b) => a.ordem - b.ordem || (a.codigo < b.codigo ? -1 : 1));
  const obrigatorias = ordenadas.filter((r) => r.classificacao === "obrigatoria");
  const preferencias = ordenadas.filter((r) => r.classificacao === "preferencia");
  const grupo = (titulo: string, id: string, lista: RegraDoConjunto[]) => (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-xl">{titulo}</h2>
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:items-start">
        {lista.map((r) => <TextoRegra key={r.codigo} regra={r} hrefEditar={hrefEditar?.(r.codigo)} />)}
      </ul>
    </section>
  );
  return (
    <>
      {grupo("Obrigatórias", "titulo-obrigatorias", obrigatorias)}
      {grupo("Preferências", "titulo-preferencias", preferencias)}
    </>
  );
}

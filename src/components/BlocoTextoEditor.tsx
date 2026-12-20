"use client";
// O bloco de texto do editor de estudos: o editor de texto da 007 com os cinco botões (Título, Negrito, Itálico, Lista
// e Link), o contador de 10.000 e o erro ligado ao campo. O texto vive no estado do editor (não no formulário), por isso
// o campo avisa cada mudança.
import { EditorTexto } from "@/components/EditorTexto";
import { MAX_TEXTO_BLOCO } from "@/lib/estudos/validacao";

export function BlocoTextoEditor({
  id,
  rotulo,
  texto,
  erro,
  aoMudar,
}: {
  id: string;
  /** Ex.: "Texto do bloco 2": o nome que o leitor de tela anuncia. */
  rotulo: string;
  texto: string;
  erro?: string;
  aoMudar: (texto: string) => void;
}) {
  return (
    <EditorTexto
      nome={`bloco-${id}`}
      rotulo={rotulo}
      defaultValue={texto}
      erro={erro}
      titulos
      italico
      limite={MAX_TEXTO_BLOCO}
      obrigatorio={false}
      aoMudar={aoMudar}
      referencias
    />
  );
}

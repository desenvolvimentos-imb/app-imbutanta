"use client";
// Botão "Incluir referência" + transporte das anotações de UM campo de prosa (feature 030, T035). Quem escreve continua sendo o
// campo do chamador; aqui só se apresenta o seletor e, quando há anotações, o campo oculto `<nome>-anotacoes` (JSON) para o
// formulário. Sem versão publicada (catálogo vazio) não desenha nada: não há o que inserir e o campo fica igual ao de antes.
import { IncluirReferencia } from "@/components/biblia/IncluirReferencia";
import type { useReferenciaNoCampo } from "@/components/biblia/useReferenciaNoCampo";
import type { Catalogo } from "@/lib/biblia/catalogo";
import { serializarAnotacoes } from "@/lib/biblia/campo-prosa";
import { catalogoPublicado } from "@/lib/biblia/publicado";

export function ReferenciaNoCampo({
  controle,
  nome,
  nomeDoCampo,
  limite,
  catalogo = catalogoPublicado(),
}: {
  controle: ReturnType<typeof useReferenciaNoCampo>;
  /** `name` do campo; o oculto das anotações usa `<nome>-anotacoes`. */
  nome: string;
  nomeDoCampo: string;
  limite?: number;
  catalogo?: Catalogo;
}) {
  if (catalogo.versoes.length === 0) return null;
  const { estado, inserir, cancelar } = controle;
  const anotacoes = serializarAnotacoes(estado.anotacoes);
  return (
    <>
      {anotacoes && <input type="hidden" name={`${nome}-anotacoes`} value={anotacoes} />}
      <IncluirReferencia
        catalogo={catalogo}
        texto={estado.texto}
        selecaoInicio={estado.inicio}
        selecaoFim={estado.fim}
        anotacoes={estado.anotacoes}
        limite={limite}
        nomeDoCampo={nomeDoCampo}
        aoInserir={inserir}
        aoCancelar={cancelar}
      />
    </>
  );
}

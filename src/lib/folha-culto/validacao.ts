import { contarCaracteres, LIMITES_DA_ORDEM as limites } from "./limites";

export type MomentoEmEdicao = {
  id?: string;
  titulo: string;
  duracao_minutos: number | null;
  observacao: string;
  responsavel_perfil_id: string | null;
  responsavel_texto: string | null;
};

function tamanhoSemEspacosDasPontas(texto: string) {
  return contarCaracteres(texto.replace(/^ +| +$/g, ""));
}

export function validarOrdem(
  momentos: readonly MomentoEmEdicao[],
  pessoasEscaladas: readonly string[],
  momentosGravados: readonly MomentoEmEdicao[],
): "limite_momentos" | "momento_invalido" | "responsavel_invalido" | null {
  if (momentos.length > limites.momentos) return "limite_momentos";

  for (const momento of momentos) {
    const { id, titulo, duracao_minutos: duracao, observacao, responsavel_texto: nome, responsavel_perfil_id: pessoa } = momento;
    const tamanhoTitulo = tamanhoSemEspacosDasPontas(titulo);
    const tamanhoNome = nome === null ? null : tamanhoSemEspacosDasPontas(nome);
    if (tamanhoTitulo < 1 || tamanhoTitulo > limites.titulo || contarCaracteres(observacao) > limites.observacao
      || (duracao !== null && (!Number.isInteger(duracao) || duracao < limites.duracaoMinima || duracao > limites.duracaoMaxima))
      || (tamanhoNome !== null && (tamanhoNome < 1 || tamanhoNome > limites.responsavel || pessoa !== null))) {
      return "momento_invalido";
    }

    if (pessoa !== null && !pessoasEscaladas.includes(pessoa)) {
      const atribuicaoMantida = id && momentosGravados.some((gravado) => gravado.id === id && gravado.responsavel_perfil_id === pessoa);
      if (!atribuicaoMantida) return "responsavel_invalido";
    }
  }

  return null;
}

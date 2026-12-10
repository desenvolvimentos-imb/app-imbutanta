// Em qual passo do cadastro fica cada campo, e qual passo abrir quando o servidor devolve erros. Puro, para testar sem navegador.
// O cadastro é UM formulário só (os dois passos estão no HTML, um deles escondido): nada é guardado entre os passos e o servidor
// valida tudo junto no envio. Os nomes são os atributos `name` dos campos, os mesmos das chaves de `erros` em `EstadoForm`.

export type PassoDoCadastro = 1 | 2;

const PASSO_2 = new Set(["sexo", "telefone", "telefone_pais", "maioridade"]);

/** Passo em que o campo aparece. Campo que não conhecemos conta como passo 1. */
export function passoDoCampo(campo: string): PassoDoCadastro {
  return PASSO_2.has(campo) ? 2 : 1;
}

/** Passo a abrir: o menor passo que tem erro (corrigir de cima para baixo); sem erros, o passo 1. */
export function passoInicial(erros: Record<string, string> | undefined): PassoDoCadastro {
  const campos = Object.keys(erros ?? {});
  if (campos.length === 0) return 1;
  return campos.some((c) => passoDoCampo(c) === 1) ? 1 : 2;
}

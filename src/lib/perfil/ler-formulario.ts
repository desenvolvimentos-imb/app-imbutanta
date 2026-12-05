// Lê e valida, NO SERVIDOR, os dados pessoais de um formulário (cadastro, completar cadastro, Minha conta).
// Devolve erros por campo (pelo `name` do campo) e os valores digitados, para a tela não apagar o que a pessoa escreveu.
import { validarTelefone } from "@/lib/telefone/validar";
import { validarConfirmacaoIdade, validarSexo, type Sexo } from "./validacao";

export type DadosLidos = {
  erros: Record<string, string>;
  valores: Record<string, string>;
  sexo?: Sexo;
  telefone?: string;
  pais?: string;
  maioridade: boolean;
};

export function lerDadosPessoais(formData: FormData, opcoes: { exigirIdade: boolean }): DadosLidos {
  const erros: Record<string, string> = {};
  const modo = formData.get("telefone_modo") === "internacional" ? "internacional" : "br";
  const valores: Record<string, string> = {
    sexo: String(formData.get("sexo") ?? ""),
    telefone: String(formData.get("telefone") ?? ""),
    telefone_modo: modo,
    telefone_pais: String(formData.get("telefone_pais") ?? ""),
    maioridade: formData.get("maioridade") ? "on" : "",
  };

  const sexo = validarSexo(valores.sexo);
  if (!sexo.ok) erros.sexo = sexo.mensagem;

  const tel = validarTelefone({ modo, numero: valores.telefone, pais: valores.telefone_pais || undefined });
  if (!tel.ok) erros[tel.campo === "pais" ? "telefone_pais" : "telefone"] = tel.mensagem;

  const maioridade = validarConfirmacaoIdade(valores.maioridade);
  if (opcoes.exigirIdade && !maioridade.ok) erros.maioridade = maioridade.mensagem;

  return {
    erros,
    valores,
    sexo: sexo.ok ? sexo.valor : undefined,
    telefone: tel.ok ? tel.e164 : undefined,
    pais: tel.ok ? tel.pais : undefined,
    maioridade: maioridade.ok,
  };
}

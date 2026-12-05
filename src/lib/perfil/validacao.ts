// Validação dos dados de perfil que vêm de formulário. Mensagens em português. O nome usa `validarNome` de `@/lib/auth/validacao`.
import type { Resultado } from "@/lib/auth/validacao";

export type Sexo = "masculino" | "feminino";

export function validarSexo(valor: unknown): Resultado<Sexo> {
  if (valor === "masculino" || valor === "feminino") return { ok: true, valor };
  return { ok: false, mensagem: "Escolha o sexo: Masculino ou Feminino." };
}

/** A caixa de confirmação de idade: só vale marcada ("on" do navegador ou "true"). */
export function validarConfirmacaoIdade(valor: unknown): Resultado<true> {
  if (valor === "on" || valor === "true") return { ok: true, valor: true };
  return { ok: false, mensagem: "Confirme que você tem 18 anos ou mais, ou que tem autorização de um responsável para usar o app." };
}

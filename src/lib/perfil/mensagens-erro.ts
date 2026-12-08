// Traduz os erros das funções de perfil do banco (a mensagem do erro é o código) para português. Nunca mostra texto técnico.
import { traduzirErro } from "@/lib/auth/mensagens-erro";
import { EXEMPLO_BR, mensagemTelefone, type MotivoTelefone } from "@/lib/telefone/mensagens";

type ErroLike = { code?: string; message?: string; details?: string } | null | undefined;

const MOTIVOS: MotivoTelefone[] = ["vazio", "formato", "tamanho", "ddd", "fixo", "repetido", "pais", "codigo_local", "numero"];

export function traduzirErroPerfil(erro: ErroLike): string {
  switch (erro?.message) {
    case "sexo_invalido":
      return "Escolha o sexo: Masculino ou Feminino.";
    case "nome_invalido":
      return "O nome precisa ter entre 2 e 100 letras.";
    case "maioridade_obrigatoria":
      return "Confirme que você tem 18 anos ou mais, ou que tem autorização de um responsável para usar o app.";
    case "telefone_invalido": {
      const motivo = MOTIVOS.find((m) => m === erro?.details) ?? "numero";
      return mensagemTelefone(motivo, { modo: "br" }).replace(`Exemplo: ${EXEMPLO_BR}.`, "").trim() || "Confira o telefone.";
    }
    default:
      return traduzirErro(erro);
  }
}

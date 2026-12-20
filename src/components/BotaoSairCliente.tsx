"use client";
// O botão Sair, capaz de limpar o aparelho: antes de a ação de servidor `sair` rodar, apaga as respostas de quiz guardadas
// neste aparelho (o aparelho pode passar para outra pessoa) e o tira da conta, para ele deixar de receber as notificações dela (feature 015, RF-034).
// O endereço de envio é lido NA HORA de sair (não ao montar o botão): a pessoa pode ter ativado as notificações depois de abrir o app.
import { sair } from "@/app/actions/sair";
import { cancelarAssinaturaSemFalhar, enderecoDoAparelhoSemFalhar } from "@/lib/notificacoes/aparelho-cliente";
import { limparBibliaDoAparelho } from "@/lib/biblia/limpeza-local";
import { limparTudo } from "@/lib/quiz/rascunho-local";
import { BotaoEnviar } from "./Botao";

async function sairDaConta(dados: FormData) {
  limparTudo();
  // Bíblia (030): marcações, posição e fila pessoais saem do aparelho antes de terminar a sessão, mesmo com pendência.
  await limparBibliaDoAparelho();
  const endereco = await enderecoDoAparelhoSemFalhar();
  if (endereco) dados.set("endereco_aparelho", endereco);
  // O servidor tira o aparelho da conta (pelo endereço acima); o navegador cancela a assinatura local.
  cancelarAssinaturaSemFalhar();
  await sair(dados);
}

export function BotaoSairCliente() {
  return (
    <form action={sairDaConta}>
      <BotaoEnviar variante="secundario" tamanho="formulario" className="!text-erro">
        Sair
      </BotaoEnviar>
    </form>
  );
}

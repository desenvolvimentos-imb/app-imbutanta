"use client";
// Tela de erro do app: aparece quando algo inesperado falha ao montar uma página (ex.: o banco
// não responde). Mensagem em português, sem texto técnico, e com saída (constituição III).
// A mensagem é NEUTRA ("esta página"): a mesma tela serve para falhar ao ler o perfil, a lista de
// ministérios ou qualquer outro dado, e em produção o Next não revela qual foi o erro.
//
// Identidade visual (021): o mesmo bloco centralizado dos estados vazios, em tom de ATENÇÃO (âmbar), NUNCA vermelho: falhar ao carregar
// não é erro de quem usa o app. O ícone é o de "sem conexão" porque, no uso real, falta de internet é a causa mais comum.
import { useEffect } from "react";
import { sair } from "@/app/actions/sair";
import { BotaoEnviar } from "@/components/Botao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { classesBotao } from "@/components/estilos-botao";
import { PaginaDeEntrada } from "@/components/padroes/PaginaDeEntrada";

export default function ErroDoApp({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // O detalhe técnico fica no console e nos logs do servidor, nunca na tela.
    console.error(error);
  }, [error]);

  return (
    <PaginaDeEntrada>
      <EstadoVazio
        tom="atencao"
        icone="sem-conexao"
        nivelDoTitulo="h1"
        titulo="Não foi possível carregar esta página"
        acao={
          <button type="button" onClick={() => retry()} className={classesBotao("primario", "formulario")}>
            Tentar de novo
          </button>
        }
      >
        <p>Algo falhou do nosso lado ao buscar os dados desta página. Isso não é culpa sua. Confira a conexão e tente de novo.</p>
        <p>Se continuar, saia e entre outra vez, ou avise a liderança da igreja.</p>
      </EstadoVazio>
      <form action={sair}>
        <BotaoEnviar variante="secundario" tamanho="formulario">
          Sair
        </BotaoEnviar>
      </form>
    </PaginaDeEntrada>
  );
}

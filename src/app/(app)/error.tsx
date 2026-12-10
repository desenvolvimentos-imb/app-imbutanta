"use client";
// Erro de UMA tela da área logada (funcionalidade 023, RF-012): o esqueleto dá lugar a esta mensagem, com "Tentar de novo", e o casco
// (cabeçalho e navegação principal) continua na tela e funcionando. Falhas do próprio casco (ler o perfil) continuam na tela de erro
// raiz (`src/app/error.tsx`), que tem a saída "Sair". Mesmo tom de ATENÇÃO (âmbar) e mesmo texto neutro daquela tela.
import { useEffect } from "react";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { classesBotao } from "@/components/estilos-botao";

export default function ErroDaTela({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // O detalhe técnico fica no console e nos logs do servidor, nunca na tela.
    console.error(error);
  }, [error]);

  return (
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
      <p>Você pode usar a navegação para ir a outra tela.</p>
    </EstadoVazio>
  );
}

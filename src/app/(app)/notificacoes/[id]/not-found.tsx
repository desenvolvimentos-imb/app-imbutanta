import Link from "next/link";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { classesBotao } from "@/components/estilos-botao";

// Notificação que não existe, é de outra pessoa ou já não está visível (conteúdo retirado, saída do ministério): a mesma tela para todos os casos,
// para não revelar se a notificação existe.
export default function NotificacaoNaoDisponivel() {
  return (
    <EstadoVazio
      icone="sino"
      nivelDoTitulo="h1"
      titulo="Notificação não disponível"
      texto="Esta notificação não está mais disponível. O conteúdo pode ter sido retirado."
      acao={
        <Link href="/notificacoes" className={classesBotao("primario")}>
          Voltar para as notificações
        </Link>
      }
    />
  );
}

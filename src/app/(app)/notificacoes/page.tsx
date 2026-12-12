import type { Metadata } from "next";
import { ListaDeNotificacoes } from "@/components/ListaDeNotificacoes";
import { Pagina } from "@/components/padroes/Pagina";
import { exigirAcesso } from "@/lib/auth/sessao";
import { contarNaoLidos, listarNotificacoes, type FiltroDeNotificacoes } from "@/lib/notificacoes/consultas";

export const metadata: Metadata = { title: "Notificações" };

// "Notificações": a lista das notificações da própria pessoa (a política de linha do banco garante isso). A tela inicial continua mostrando as pendências;
// as notificações não a substituem (RF-009). Filtro "Não lidos" pela consulta `?filtro=nao_lidos`; qualquer outro valor vira "Todos".
export default async function PaginaNotificacoes({ searchParams }: { searchParams: Promise<{ filtro?: string }> }) {
  await exigirAcesso("/notificacoes");
  const { filtro: pedido } = await searchParams;
  const filtro: FiltroDeNotificacoes = pedido === "nao_lidos" ? "nao_lidos" : "todos";
  const [pagina, naoLidos] = await Promise.all([listarNotificacoes({ filtro }), contarNaoLidos()]);

  return (
    <Pagina variante="leitura">
      <h1 className="text-[28px] leading-tight">Notificações</h1>
      {/* `key` refaz a lista ao trocar o filtro, para não misturar páginas carregadas de um filtro com o outro. */}
      <ListaDeNotificacoes key={filtro} filtro={filtro} notificacoesIniciais={pagina.notificacoes} cursorInicial={pagina.proximoCursor} naoLidos={naoLidos} />
    </Pagina>
  );
}

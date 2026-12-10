import type { Metadata } from "next";
import { ListaDeAvisos } from "@/components/ListaDeAvisos";
import { Pagina } from "@/components/padroes/Pagina";
import { exigirAcesso } from "@/lib/auth/sessao";
import { contarNaoLidos, listarAvisos, type FiltroDeAvisos } from "@/lib/avisos/consultas";

export const metadata: Metadata = { title: "Avisos" };

// "Avisos": a lista dos avisos da própria pessoa (a política de linha do banco garante isso). A tela inicial continua mostrando as pendências;
// os avisos não a substituem (RF-009). Filtro "Não lidos" pela consulta `?filtro=nao_lidos`; qualquer outro valor vira "Todos".
export default async function PaginaAvisos({ searchParams }: { searchParams: Promise<{ filtro?: string }> }) {
  await exigirAcesso("/avisos");
  const { filtro: pedido } = await searchParams;
  const filtro: FiltroDeAvisos = pedido === "nao_lidos" ? "nao_lidos" : "todos";
  const [pagina, naoLidos] = await Promise.all([listarAvisos({ filtro }), contarNaoLidos()]);

  return (
    <Pagina variante="leitura">
      <h1 className="text-[28px] leading-tight">Avisos</h1>
      {/* `key` refaz a lista ao trocar o filtro, para não misturar páginas carregadas de um filtro com o outro. */}
      <ListaDeAvisos key={filtro} filtro={filtro} avisosIniciais={pagina.avisos} cursorInicial={pagina.proximoCursor} naoLidos={naoLidos} />
    </Pagina>
  );
}

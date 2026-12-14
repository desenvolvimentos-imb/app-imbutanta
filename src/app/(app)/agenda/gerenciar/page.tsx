import type { Metadata } from "next";
import Link from "next/link";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MensagemInfo } from "@/components/MensagemErro";
import { TabelaDeTrabalho } from "@/components/padroes/TabelaDeTrabalho";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarGerenciaveis, ministeriosDoFiltro } from "@/lib/agenda/consultas";
import { dataCurta, textoDoHorario } from "@/lib/agenda/formatar";
import { DADOS_DO_TIPO } from "@/lib/agenda/tipos";

export const metadata: Metadata = { title: "Gerenciar agenda" };

const PASSO = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALERTAS: Record<string, string> = { excluido: "Evento excluído." };

// Gestão da agenda (024, RF-027): os eventos do escopo da pessoa (o banco já restringe: líder só vê os dos ministérios que lidera mais os que lê),
// com busca por título e filtro por ministério. Uma linha por evento (a próxima data).
export default async function PaginaGerenciarAgenda({ searchParams }: { searchParams: Promise<{ busca?: string; ministerio?: string; limite?: string; alerta?: string }> }) {
  const perfil = await exigirAcesso("/agenda/gerenciar");
  const sp = await searchParams;
  const busca = (sp.busca ?? "").slice(0, 80);
  const ministerio = sp.ministerio === "igreja" || (sp.ministerio && UUID.test(sp.ministerio)) ? sp.ministerio : "";
  const limite = Math.min(Math.max(Number(sp.limite) || PASSO, PASSO), 500);
  const [todos, ministerios] = await Promise.all([listarGerenciaveis({ busca, ministerio }), ministeriosDoFiltro()]);
  // Líder só gerencia os do próprio ministério: o botão Editar leva à tela, e o banco recusa o resto. Aqui só se lista o que ele devolveu.
  const itens = todos.slice(0, limite);
  const filtrando = busca || ministerio;
  const base = new URLSearchParams();
  if (busca) base.set("busca", busca);
  if (ministerio) base.set("ministerio", ministerio);

  return (
    <>
      <h1 className="text-[28px] leading-tight">Gerenciar agenda</h1>
      <MensagemInfo texto={sp.alerta ? ALERTAS[sp.alerta] : undefined} />
      <form method="get" role="search" aria-label="Buscar eventos" className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_16rem_auto] sm:items-end">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="busca" className={CLASSES_ROTULO}>
            Buscar por título
          </label>
          <input id="busca" name="busca" type="search" defaultValue={busca} maxLength={80} className={CLASSES_CAMPO} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ministerio" className={CLASSES_ROTULO}>
            Ministério
          </label>
          <select id="ministerio" name="ministerio" defaultValue={ministerio} className={CLASSES_CAMPO}>
            <option value="">Todos</option>
            <option value="igreja">Igreja toda</option>
            {ministerios.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className={`${classesBotao("secundario")} sm:!w-auto sm:px-8`}>
          Buscar
        </button>
      </form>
      {itens.length === 0 ? (
        <EstadoVazio
          icone="calendario"
          titulo={filtrando ? "Nenhum evento encontrado." : "Nenhum evento para gerenciar."}
          texto={filtrando ? "Tente outro título ou outro ministério." : perfil.papel === "administrador" ? "Crie o primeiro evento da igreja." : "Crie um evento do seu ministério."}
          acao={
            <Link href="/agenda/gerenciar/novo" className={classesBotao("primario")}>
              Novo evento
            </Link>
          }
        />
      ) : (
        <TabelaDeTrabalho rotulo="Eventos">
          <table className="w-full min-w-[40rem] border-collapse text-left text-base">
            <caption className="sr-only">Eventos da agenda que você gerencia</caption>
            <thead>
              <tr className="text-sm text-tinta-suave">
                <th scope="col" className="p-3">Evento</th>
                <th scope="col" className="p-3">Quando</th>
                <th scope="col" className="p-3">Ministério</th>
                <th scope="col" className="p-3">Situação</th>
              </tr>
            </thead>
            <tbody>
              {itens.map((o) => (
                <tr key={o.evento_id} className="border-t border-borda">
                  <th scope="row" className="p-3 font-bold">
                    <Link href={`/agenda/gerenciar/${o.evento_id}?ocorrencia=${o.ocorrencia_id}`} className="text-marca underline">
                      {o.titulo}
                    </Link>
                    <span className="flex items-center gap-1 text-[13px] font-normal text-tinta-suave">
                      <Icone nome={DADOS_DO_TIPO[o.tipo].icone} tamanho={20} className="size-4" />
                      {DADOS_DO_TIPO[o.tipo].rotulo}
                    </span>
                  </th>
                  <td className="p-3">
                    {dataCurta(o.data)}
                    <span className="block text-[13px] text-tinta-suave">{textoDoHorario(o)}</span>
                  </td>
                  <td className="p-3">{o.ministerio_nome ?? "Igreja toda"}</td>
                  <td className="p-3">
                    <span className="flex flex-wrap gap-1">
                      {o.cancelada && <Etiqueta tom="atencao">Cancelado</Etiqueta>}
                      {o.so_lideranca && <Etiqueta tom="discreta">Só liderança</Etiqueta>}
                      {o.repeticao !== "nao_repete" && <Etiqueta tom="neutra">Repete</Etiqueta>}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TabelaDeTrabalho>
      )}
      {todos.length > limite && (
        <Link href={`/agenda/gerenciar?${new URLSearchParams({ ...Object.fromEntries(base), limite: String(limite + PASSO) })}`} className={`${classesBotao("secundario")} sm:!w-auto sm:self-center sm:px-8`}>
          Mostrar mais
        </Link>
      )}
    </>
  );
}

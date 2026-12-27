import type { Metadata } from "next";
import Link from "next/link";
import { CLASSES_LINHA, CLASSES_LINHAS } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_ROTULO } from "@/components/estilos-campo";
import { BuscaComFiltros } from "@/components/BuscaComFiltros";
import { CampoDeBusca } from "@/components/CampoDeBusca";
import { FiltroQueEnvia } from "@/components/FiltroQueEnvia";
import { MensagemInfo } from "@/components/MensagemErro";
import { EnvelopeDeTabela } from "@/components/padroes/EnvelopeDeTabela";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarGerenciaveis, ministeriosDoFiltro } from "@/lib/agenda/consultas";
import { organizoCultos } from "@/lib/cultos/consultas";
import { dataCurta, textoDoHorario } from "@/lib/agenda/formatar";
import { DADOS_DO_TIPO, type Ocorrencia } from "@/lib/agenda/tipos";

export const metadata: Metadata = { title: "Gerenciar agenda" };

const PASSO = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALERTAS: Record<string, string> = { excluido: "Evento excluído." };

const enderecoDaEdicao = (o: Ocorrencia) => `/agenda/gerenciar/${o.evento_id}?ocorrencia=${o.ocorrencia_id}`;

function TipoDoEvento({ o }: { o: Ocorrencia }) {
  return (
    <span className="flex items-center gap-1 text-[13px] font-normal text-tinta-suave">
      <Icone nome={DADOS_DO_TIPO[o.tipo].icone} tamanho={20} className="size-4" />
      {DADOS_DO_TIPO[o.tipo].rotulo}
    </span>
  );
}

function Situacoes({ o }: { o: Ocorrencia }) {
  return (
    <span className="flex flex-wrap gap-1 empty:hidden">
      {o.cancelada && <Etiqueta tom="atencao">Cancelado</Etiqueta>}
      {o.so_lideranca && <Etiqueta tom="discreta">Só liderança</Etiqueta>}
      {o.repeticao !== "nao_repete" && <Etiqueta tom="neutra">Repete</Etiqueta>}
    </span>
  );
}

// Gestão da agenda (024, RF-027): os eventos do escopo da pessoa (o banco já restringe: líder só vê os dos ministérios que lidera mais os que lê),
// com busca por título e filtro por ministério. Uma linha por evento (a próxima data).
export default async function PaginaGerenciarAgenda({ searchParams }: { searchParams: Promise<{ busca?: string; ministerio?: string; limite?: string; alerta?: string }> }) {
  const perfil = await exigirAcesso("/agenda/gerenciar");
  const sp = await searchParams;
  const busca = (sp.busca ?? "").slice(0, 80);
  const ministerio = sp.ministerio === "igreja" || (sp.ministerio && UUID.test(sp.ministerio)) ? sp.ministerio : "";
  const limite = Math.min(Math.max(Number(sp.limite) || PASSO, PASSO), 500);
  const [todos, ministerios, organizaCultos] = await Promise.all([listarGerenciaveis({ busca, ministerio }), ministeriosDoFiltro(), organizoCultos().catch(() => false)]);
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
      <div className="flex flex-wrap gap-3">
        <Link href="/agenda/gerenciar/novo" className={`${classesBotao("primario")} sm:!w-auto sm:px-8`}>
          Novo evento
        </Link>
        {organizaCultos && (
          <Link href="/cultos" className={`${classesBotao("secundario")} sm:!w-auto sm:px-8`}>
            Organizar cultos
          </Link>
        )}
      </div>
      <form method="get" role="search" aria-label="Buscar eventos">
        <BuscaComFiltros busca={<CampoDeBusca id="busca" nome="busca" rotulo="Buscar por título" dica="Buscar evento" valor={busca} maximo={80} />} ativos={ministerio ? 1 : 0}>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ministerio" className={CLASSES_ROTULO}>
              Ministério
            </label>
            {/* Escolher já busca; sem JavaScript, o botão "Buscar" envia os dois campos. */}
            <FiltroQueEnvia id="ministerio" nome="ministerio" valor={ministerio}>
              <option value="">Todos</option>
              <option value="igreja">Igreja toda</option>
              {ministerios.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nome}
                </option>
              ))}
            </FiltroQueEnvia>
          </div>
        </BuscaComFiltros>
      </form>
      {itens.length === 0 ? (
        <EstadoVazio
          icone="calendario"
          titulo={filtrando ? "Nenhum evento encontrado." : "Nenhum evento para gerenciar."}
          texto={filtrando ? "Tente outro título ou outro ministério." : perfil.papel === "administrador" ? "Crie o primeiro evento da igreja." : "Crie um evento do seu ministério."}
        />
      ) : (
        <EnvelopeDeTabela
          titulo="Eventos"
          legenda="Eventos da agenda que você gerencia"
          tituloSoNoComputador
          linhas={itens}
          chave={(o) => o.evento_id}
          colunas={[
            {
              id: "evento",
              rotulo: "Evento",
              celula: (o) => (
                <>
                  <Link href={enderecoDaEdicao(o)} className="text-marca underline">
                    {o.titulo}
                  </Link>
                  <TipoDoEvento o={o} />
                </>
              ),
            },
            {
              id: "quando",
              rotulo: "Quando",
              celula: (o) => (
                <>
                  {dataCurta(o.data)}
                  <span className="block text-[13px] text-tinta-suave">{textoDoHorario(o)}</span>
                </>
              ),
            },
            { id: "ministerio", rotulo: "Ministério", celula: (o) => o.ministerio_nome ?? "Igreja toda" },
            { id: "situacao", rotulo: "Situação", celula: (o) => <Situacoes o={o} /> },
          ]}
          celular={
            <ul aria-label="Eventos da agenda que você gerencia" className={`${CLASSES_LINHAS} md:hidden`}>
              {itens.map((o) => (
                <li key={o.evento_id}>
                  <Link href={enderecoDaEdicao(o)} className={`${CLASSES_LINHA} flex-col !items-start !gap-0.5`}>
                    <span className="break-words text-base font-bold leading-snug text-marca">{o.titulo}</span>
                    <span className="flex flex-wrap items-center gap-x-2 text-[13px] text-tinta-suave">
                      <span className="font-bold">
                        {dataCurta(o.data)} · {textoDoHorario(o)}
                      </span>
                      <TipoDoEvento o={o} />
                      <span>{o.ministerio_nome ?? "Igreja toda"}</span>
                    </span>
                    <Situacoes o={o} />
                  </Link>
                </li>
              ))}
            </ul>
          }
        />
      )}
      {todos.length > limite && (
        <Link href={`/agenda/gerenciar?${new URLSearchParams({ ...Object.fromEntries(base), limite: String(limite + PASSO) })}`} className={`${classesBotao("secundario")} sm:!w-auto sm:self-center sm:px-8`}>
          Mostrar mais
        </Link>
      )}
    </>
  );
}

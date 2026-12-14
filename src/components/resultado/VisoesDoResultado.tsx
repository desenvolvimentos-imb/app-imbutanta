// As três visões do "Resultado do mês" (027): conferência, relatório de participações e limitações da última geração. São os corpos
// das telas que existiam separadas (agora uma só tela com três visões), sem mudar o que mostram. Componentes de servidor.
import Link from "next/link";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { NavegacaoDeMes } from "@/components/base/NavegacaoDeMes";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { ListaConferencia } from "@/components/ListaConferencia";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { SeloVersaoRegras } from "@/components/SeloVersaoRegras";
import { TabelaLimitacoes } from "@/components/TabelaLimitacoes";
import { TabelaRelatorio } from "@/components/TabelaRelatorio";
import { mesAnterior, mesSeguinte } from "@/lib/agenda/grade";
import { montarConferencia } from "@/lib/louvor/conferencia";
import { ErroDadosLouvor, lerDadosLouvor, lerUltimaGeracao } from "@/lib/louvor/dados";
import { primeiroDiaDoMes, rotuloDoMes } from "@/lib/louvor/mes";
import { montarRelatorio } from "@/lib/louvor/relatorio";

const hojeEmSaoPaulo = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

/** `mes` vem como AAAA-MM; sem ele ou inválido, vale o mês atual. Devolve AAAA-MM-01. */
export const mesDoPedido = (mes?: string) => (/^\d{4}-\d{2}$/.test(mes ?? "") ? `${mes}-01` : primeiroDiaDoMes(hojeEmSaoPaulo()));

// Atalho para saltar a um mês distante (continua um formulário GET): a navegação de mês em si é a mesma da Agenda (028).
function SeletorDeMes({ visao, mes }: { visao: string; mes: string }) {
  return (
    <form method="get" className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <input type="hidden" name="visao" value={visao} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="mes" className={CLASSES_ROTULO}>Mês</label>
        <input id="mes" name="mes" type="month" defaultValue={mes.slice(0, 7)} className={`${CLASSES_CAMPO} sm:w-auto`} />
      </div>
      <button type="submit" className={`${classesBotao("secundario")} sm:w-auto sm:px-8`}>Ver o mês</button>
    </form>
  );
}

function CabecalhoDoMes({ visao, mes }: { visao: string; mes: string }) {
  const aaaaMm = mes.slice(0, 7);
  const para = (m: string) => `?visao=${visao}&mes=${m}`;
  return (
    <NavegacaoDeMes
      rotulo="Mês do resultado"
      nomeDoMes={rotuloDoMes(mes)}
      anteriorHref={para(mesAnterior(aaaaMm))}
      proximoHref={para(mesSeguinte(aaaaMm))}
      hojeHref={aaaaMm !== mesDoPedido().slice(0, 7) ? `?visao=${visao}` : undefined}
      atalho={<SeletorDeMes visao={visao} mes={mes} />}
    />
  );
}

// A conferência é SEMPRE das escalas atuais (rascunhos e publicadas).
export async function ConferenciaDoMes({ ministerioId, mes }: { ministerioId: string; mes: string }) {
  let conferencia = null;
  let versaoRegras: { numero: number; publicadaEm: string } | null = null;
  let erro = "";
  try {
    const retrato = await lerDadosLouvor(ministerioId, mes);
    if (retrato) {
      conferencia = montarConferencia(retrato.dados);
      versaoRegras = { numero: retrato.versaoRegras.numero, publicadaEm: retrato.versaoRegras.publicadaEm };
    }
  } catch (e) {
    if (e instanceof ErroDadosLouvor) erro = e.message;
    else throw e;
  }
  return (
    <>
      <CabecalhoDoMes visao="conferencia" mes={mes} />
      {versaoRegras && <SeloVersaoRegras numero={versaoRegras.numero} publicadaEm={versaoRegras.publicadaEm} />}
      {erro ? <MensagemErro texto={erro} /> : conferencia && <ListaConferencia conferencia={conferencia} rotuloDoMes={rotuloDoMes(mes)} />}
    </>
  );
}

// O relatório é calculado das escalas ATUAIS, refletindo as edições.
export async function RelatorioDoMes({ ministerioId, mes }: { ministerioId: string; mes: string }) {
  let linhas = null;
  let erro = "";
  try {
    const retrato = await lerDadosLouvor(ministerioId, mes);
    if (retrato) linhas = montarRelatorio(retrato.dados);
  } catch (e) {
    if (e instanceof ErroDadosLouvor) erro = e.message;
    else throw e;
  }
  return (
    <>
      <CabecalhoDoMes visao="relatorio" mes={mes} />
      <p className="text-base text-tinta-suave">Calculado das escalas atuais do mês (rascunhos e publicadas), inclusive as edições do líder.</p>
      {erro ? <MensagemErro texto={erro} /> : linhas && <TabelaRelatorio linhas={linhas} />}
    </>
  );
}

// As limitações são da ÚLTIMA geração (ficam até a próxima); não são recalculadas depois de edições.
export async function LimitacoesDaGeracao({ ministerioId, ativo }: { ministerioId: string; ativo: boolean }) {
  const geracao = await lerUltimaGeracao(ministerioId);
  if (!geracao) {
    return (
      <EstadoVazio
        icone="relogio"
        titulo="Nenhuma geração feita ainda."
        acao={ativo ? <Link href={`/ministerios/${ministerioId}/louvor/gerar`} className={classesBotao("primario")}>Gerar a partir da disponibilidade</Link> : undefined}
      />
    );
  }
  return (
    <>
      <MensagemInfo
        texto={`Gerada em ${new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date(geracao.gerada_em))}${geracao.gerada_por_nome ? ` por ${geracao.gerada_por_nome}` : ""} (${rotuloDoMes(geracao.mes)}). Fica aqui até a próxima geração.`}
      />
      {geracao.versao_regras && <SeloVersaoRegras numero={geracao.versao_regras.numero} publicadaEm={geracao.versao_regras.publicada_em} />}
      <TabelaLimitacoes limitacoes={geracao.limitacoes} />
    </>
  );
}

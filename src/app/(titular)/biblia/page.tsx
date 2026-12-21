import type { Metadata } from "next";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Pagina } from "@/components/padroes/Pagina";
import { exigirAcesso } from "@/lib/auth/sessao";
import { escolherAbertura, VERSAO_PADRAO_DO_APP } from "@/lib/biblia/abertura";
import { lerAceiteDoServidor } from "@/lib/biblia/aceite-servidor";
import { PERSISTENCIA_PESSOAL_LIBERADA, podePersistir } from "@/lib/biblia/configuracao";
import { lerEndereco } from "@/lib/biblia/enderecos";
import { PersistenciaDaLeitura } from "@/components/biblia/PersistenciaDaLeitura";
import { criarClienteServidor } from "@/lib/supabase/server";
import { LeitorBiblia } from "@/components/biblia/LeitorBiblia";
import { lerCapitulo } from "@/lib/biblia/capitulo-servidor";
import { catalogoPublicado, versoesPublicadas } from "@/lib/biblia/publicado";

export const metadata: Metadata = { title: "Bíblia" };

// Leitura da Bíblia (feature 030, T019): qualquer pessoa logada, de qualquer situação de conta (o layout `(titular)` escolhe a moldura).
// A versão publicada é a BLIVRE TR (ADR 0043); sem versão publicada a tela diz que a Bíblia ainda não está disponível. Esta página NÃO grava nada pessoal: marcação,
// posição e versão padrão dependem do aceite (T013, T064–T066) e do leitor (T020/T022), ainda não construídos.
export default async function PaginaBiblia({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const perfil = await exigirAcesso("/biblia");
  const catalogo = catalogoPublicado();
  const leitura = lerEndereco(await searchParams, catalogo);
  const versoes = versoesPublicadas();
  // Só com aceite ativo (e trava liberada) a leitura retoma posição e preferência; sem isso abre na versão padrão do app, sem retomar.
  const aceite = await lerAceiteDoServidor();
  let posicao: { versao: string; livro: string; capitulo: number } | null = null;
  let preferencia: string | null = null;
  if (podePersistir(aceite)) {
    const { data } = await (await criarClienteServidor()).rpc("biblia_ler_estado", { p_geracao: null, p_desde: 0, p_cursor: null });
    const estado = (data as { estado?: { versao_padrao?: string | null; posicao?: typeof posicao } | null } | null)?.estado;
    posicao = estado?.posicao ?? null;
    preferencia = estado?.versao_padrao ?? null;
  }
  const alvoPedido = leitura.tipo === "alvo" ? leitura.alvo : undefined;
  const abertura = escolherAbertura({ catalogo, versoes, alvo: alvoPedido, posicao, preferencia });
  // Capítulo lido no servidor, um por vez, só para pessoa autenticada (T070/T071). Falha ou texto ainda não importado neste ambiente: `null`, e nada é
  // guardado (a posição só vale depois de o capítulo renderizar de verdade).
  let unidades: { numero: number; texto: string }[] | null = null;
  let textoIndisponivel = false;
  if (abertura) {
    const lido = await lerCapitulo(abertura.versao, abertura.livro, abertura.capitulo);
    if (lido.ok) unidades = lido.capitulo.unidades;
    else textoIndisponivel = lido.erro === "versao_indisponivel";
  }
  const decisao = aceite.aceito ? "aceito" : aceite.motivo === "nao_decidido" || aceite.motivo === "aviso_desatualizado" ? "pendente" : "outra";

  return (
    <Pagina variante="leitura">
      <h1 className="text-[28px] leading-tight">Bíblia</h1>
      {leitura.tipo === "invalido" && (
        <p role="status" className="text-base text-tinta-suave">
          Essa referência não está disponível.
        </p>
      )}
      {textoIndisponivel && (
        <p role="status" className="text-base text-tinta-suave">
          O texto desta versão ainda não foi carregado neste ambiente.
        </p>
      )}
      {abertura ? (
        <>
          <PersistenciaDaLeitura pessoaId={perfil.id} liberada={PERSISTENCIA_PESSOAL_LIBERADA} decisao={decisao} posicao={unidades ? { versao: abertura.versao, livro: abertura.livro, capitulo: abertura.capitulo } : null} />
          <LeitorBiblia
            versoes={versoes}
            catalogo={catalogo}
            versao={abertura.versao}
            livro={abertura.livro}
            capitulo={abertura.capitulo}
            unidades={unidades}
            versiculoEmFoco={abertura.versiculo}
            versiculoFimEmFoco={abertura.versiculoFim}
            pessoal={PERSISTENCIA_PESSOAL_LIBERADA && decisao === "aceito" ? { pessoaId: perfil.id, versaoPadrao: preferencia ?? VERSAO_PADRAO_DO_APP } : undefined}
          />
        </>
      ) : (
        <EstadoVazio
          icone="livro"
          titulo="A Bíblia ainda não está disponível"
          texto="Estamos terminando de preparar os textos. Em breve você poderá ler aqui e abrir as referências dos avisos e estudos."
        />
      )}
    </Pagina>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AbasDoMinisterio } from "@/components/AbasDoMinisterio";
import { BuscaPessoa } from "@/components/BuscaPessoa";
import { GerenciarFuncoes } from "@/components/GerenciarFuncoes";
import { ListaDaEquipe } from "@/components/ListaDaEquipe";
import { MensagemAtencao, MensagemInfo } from "@/components/MensagemErro";
import { PedidosDoMinisterio } from "@/components/PedidosDoMinisterio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarAptidoes, listarFuncoes } from "@/lib/escalas/consultas";
import { ehGestorDoMinisterio } from "@/lib/escalas/gestao";
import { listarDadosApoio, ministerioTemGeracao } from "@/lib/louvor/dados";
import { idsSemSexoNaComposicao, textoSemSexo } from "@/lib/louvor/sem-sexo";
import {
  buscarPessoas, listarMinhasParticipacoes, listarParticipantes, listarPedidosPendentes, obterMinisterio,
} from "@/lib/ministerios/consultas";
import { listarContatosMinisterio } from "@/lib/perfil/consultas";

export const metadata: Metadata = { title: "Equipe do ministério" };

// Equipe (027): todas as pessoas do ministério numa tela. Quem gere toca na pessoa e resolve tudo no painel (aptidões, papel, remover e,
// com geração, grupo familiar, dependências e exceções); participante comum só lê. Quem não participa nem gere recebe "não encontrado".
export default async function PaginaEquipe({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ busca?: string; filtro?: string }> }) {
  const { id } = await params;
  const { busca = "", filtro } = await searchParams;
  const perfil = await exigirAcesso(`/ministerios/${id}/equipe`);

  const ministerio = await obterMinisterio(id);
  if (!ministerio) notFound();
  const [gere, participacoes] = await Promise.all([ehGestorDoMinisterio(perfil, ministerio.id), listarMinhasParticipacoes()]);
  const participa = participacoes.some((p) => p.ministerio_id === ministerio.id);
  if (!gere && !participa) notFound();
  const podeGerir = gere && ministerio.ativo;
  const temGeracao = podeGerir ? await ministerioTemGeracao(ministerio.id) : false;

  // O banco só devolve a lista a administrador, líder e participantes; contatos, pedidos e cadastros do Louvor, só a quem gere.
  const [participantes, funcoes, aptidoes, contatos, pedidos, apoio, resultados] = await Promise.all([
    listarParticipantes(ministerio.id),
    listarFuncoes(ministerio.id, true),
    listarAptidoes(ministerio.id),
    podeGerir ? listarContatosMinisterio(ministerio.id).catch(() => new Map()) : Promise.resolve(new Map()),
    podeGerir ? listarPedidosPendentes().then((l) => l.filter((p) => p.ministerio_id === ministerio.id)) : Promise.resolve([]),
    temGeracao ? listarDadosApoio(ministerio.id) : Promise.resolve(null),
    podeGerir ? buscarPessoas(ministerio.id, busca) : Promise.resolve([]),
  ]);
  const semSexo = apoio ? idsSemSexoNaComposicao(apoio.participantes) : [];

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="break-words text-[28px] leading-tight">Equipe</h1>
        <p><Etiqueta>{ministerio.nome}</Etiqueta></p>
      </header>
      <AbasDoMinisterio ministerioId={ministerio.id} atual="equipe" gere={gere} participa={participa} />
      {!ministerio.ativo && <MensagemInfo texto="Ministério desativado: só é possível consultar." />}
      <PedidosDoMinisterio pedidos={pedidos} />
      <MensagemAtencao texto={textoSemSexo(semSexo.length)} />
      <ListaDaEquipe
        key={filtro ?? "todos"}
        ministerioId={ministerio.id}
        participantes={participantes}
        funcoes={funcoes}
        aptidoes={aptidoes}
        gere={gere}
        ativo={ministerio.ativo}
        temGeracao={temGeracao}
        contatos={Object.fromEntries(contatos)}
        apoio={apoio}
        semSexo={semSexo}
        filtroInicial={filtro}
      />
      {podeGerir && (
        <section aria-labelledby="titulo-adicionar" className="flex flex-col gap-3">
          <h2 id="titulo-adicionar" className="text-[19px] leading-snug">Adicionar pessoa</h2>
          <BuscaPessoa ministerioId={ministerio.id} termo={busca} resultados={resultados} />
        </section>
      )}
      {podeGerir && <GerenciarFuncoes ministerioId={ministerio.id} funcoes={funcoes} />}
    </>
  );
}

"use client";
// Lista da Equipe (027): todas as pessoas do ministério numa lista compacta (padrão das listas de pessoas, 022), com as aptidões em
// etiquetas. Quem gere toca na pessoa e abre o painel com tudo sobre ela; participante comum só lê. Esconder não é segurança.
import { useMemo } from "react";
import { AcaoWhatsApp } from "@/components/AcaoWhatsApp";
import { Etiqueta } from "@/components/base/Etiqueta";
import { EtiquetaDePapel, ListaDePessoas, type ColunaDePessoa } from "@/components/padroes/ListaDePessoas";
import { PainelDaPessoa } from "@/components/PainelDaPessoa";
import type { AptidaoDaPessoa, FuncaoMinisterio } from "@/lib/escalas/consultas";
import type { DadosApoio } from "@/lib/louvor/dados";
import type { Participante } from "@/lib/ministerios/consultas";
import { etiquetasDeAptidao, secoesDoPainel, type ContatoDaEquipe } from "@/lib/ministerios/organizacao";

type Linha = Participante & { id: string };

type Props = {
  ministerioId: string;
  participantes: Participante[];
  funcoes: FuncaoMinisterio[];
  aptidoes: AptidaoDaPessoa[];
  gere: boolean;
  ativo: boolean;
  temGeracao: boolean;
  contatos: Record<string, ContatoDaEquipe>;
  apoio: DadosApoio | null;
  /** Ids das pessoas do aviso "sem sexo informado" (só com geração e para quem gere). */
  semSexo: string[];
  filtroInicial?: string;
};

export function ListaDaEquipe({ ministerioId, participantes, funcoes, aptidoes, gere, ativo, temGeracao, contatos, apoio, semSexo, filtroInicial }: Props) {
  // Mesma lista enquanto o servidor não mandar outra: a folha só fecha quando a lista de fato muda.
  // O servidor manda a lista de novo a cada gravação (até quando dá erro), com outra identidade mas o mesmo conteúdo: a chave pelo conteúdo
  // mantém o painel aberto (a mensagem de erro ou de sucesso continua na tela) e só o fecha quando as pessoas ou os papéis mudam de verdade.
  const chave = JSON.stringify(participantes);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const linhas = useMemo<Linha[]>(() => participantes.map((p) => ({ ...p, id: p.perfil_id })), [chave]);
  const secoes = secoesDoPainel({ gere, ativo, temGeracao });
  const semSexoSet = useMemo(() => new Set(semSexo), [semSexo]);
  const aptidoesDe = (id: string) => aptidoes.filter((a) => a.perfil_id === id);

  const temContato = gere && Object.values(contatos).some((c) => c?.telefone && c?.whatsapp);
  const colunas: ColunaDePessoa<Linha>[] = [
    {
      titulo: "Aptidões",
      celula: (p) => {
        const nomes = etiquetasDeAptidao(aptidoesDe(p.perfil_id), funcoes);
        return nomes.length === 0 ? (
          <span className="text-sm text-tinta-suave">Sem aptidões</span>
        ) : (
          <span className="flex flex-wrap gap-1">{nomes.map((n) => <Etiqueta key={n} tom="discreta">{n}</Etiqueta>)}</span>
        );
      },
    },
    // Na tabela o telefone fica na coluna e o link do WhatsApp logo ao lado; no celular tudo isso está no painel da pessoa.
    ...(temContato
      ? [{
          titulo: "Contato",
          celula: (p: Linha) => {
            const c = contatos[p.perfil_id];
            if (!c?.telefone) return "";
            return (
              <span className="flex flex-wrap items-center gap-2">
                <span>{c.telefone}</span>
                {c.whatsapp && <AcaoWhatsApp nome={p.nome} telefone={c.telefone} whatsapp={c.whatsapp} variante="icone" />}
              </span>
            );
          },
        }]
      : []),
  ];

  return (
    <ListaDePessoas<Linha>
      rotulo="Equipe"
      rotuloDaBusca="Buscar na equipe"
      pessoas={linhas}
      papel={(p) => <EtiquetaDePapel lider={p.papel === "lider"} />}
      // Na linha compacta (celular) as aptidões vêm logo sob o nome; na tabela, na coluna própria.
      apoio={(p) => {
        const nomes = etiquetasDeAptidao(aptidoesDe(p.perfil_id), funcoes);
        return <span className="lg:hidden">{nomes.length === 0 ? "Sem aptidões" : nomes.join(", ")}</span>;
      }}
      colunas={colunas}
      filtros={[
        { id: "lideres", rotulo: "Líderes", criterio: (p) => p.papel === "lider" },
        ...(gere && temGeracao ? [{ id: "sem-sexo", rotulo: "Sem sexo informado", criterio: (p: Linha) => semSexoSet.has(p.perfil_id) }] : []),
      ]}
      filtroInicial={filtroInicial}
      vazio="Ninguém participa deste ministério ainda."
      acoesSempreEmFolha
      acoes={
        secoes.length > 0
          ? (p) => (
              <PainelDaPessoa
                ministerioId={ministerioId}
                pessoa={p}
                secoes={secoes}
                funcoes={funcoes}
                aptidoes={aptidoesDe(p.perfil_id)}
                contato={contatos[p.perfil_id]}
                apoio={apoio}
              />
            )
          : undefined
      }
    />
  );
}

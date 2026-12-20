"use client";
// PERSISTÊNCIA DA LEITURA (feature 030, T022/T064/T066). Faz duas coisas, e só quando a trava de código está liberada:
//  1. antes do primeiro uso que guardaria algo, mostra o aviso de finalidade e grava a decisão (aceitar ou "agora não");
//  2. com aceite ativo, depois que o capítulo foi renderizado, guarda a posição de leitura (fila local + envio ao servidor).
// Com a trava desligada ou sem aceite, NÃO renderiza nada e NÃO toca no aparelho nem na rede. Visitante nunca chega aqui.
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { aceitarConsentimentoBiblia, recusarConsentimentoBiblia } from "@/app/actions/biblia-consentimento";
import { abrirPessoal, lerDonoPessoal } from "@/lib/biblia/armazenamento";
import { escutarLimpeza } from "@/lib/biblia/limpeza-local";
import { rpcPorAcoes } from "@/lib/biblia/rpc-por-acoes";
import { definirPosicao, sincronizar } from "@/lib/biblia/sincronizacao";
import { AvisoConsentimento } from "./AvisoConsentimento";

export type Props = {
  pessoaId: string;
  /** Espelha `PERSISTENCIA_PESSOAL_LIBERADA` (lido no servidor). */
  liberada: boolean;
  /** "pendente": ainda não decidiu (ou aviso desatualizado); "aceito"; qualquer outra coisa: nada a fazer. */
  decisao: "pendente" | "aceito" | "outra";
  posicao: { versao: string; livro: string; capitulo: number } | null;
};

const ACEITO = { aceito: true, motivo: "aceito" } as const;

export function PersistenciaDaLeitura({ pessoaId, liberada, decisao, posicao }: Props) {
  const roteador = useRouter();
  const [ocupado, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [indisponivel, setIndisponivel] = useState(false);

  useEffect(() => escutarLimpeza(() => roteador.refresh()), [roteador]);

  const chave = posicao ? `${posicao.versao}|${posicao.livro}|${posicao.capitulo}` : null;
  useEffect(() => {
    if (!liberada || decisao !== "aceito" || !posicao) return;
    let cancelado = false;
    (async () => {
      try {
        const banco = await abrirPessoal();
        const base = { banco, rpc: rpcPorAcoes, pessoa: pessoaId, aceite: ACEITO };
        await sincronizar(base); // confere a geração ANTES de gravar ou enviar
        const dono = await lerDonoPessoal(banco);
        if (cancelado || !dono.ok || !dono.dono || dono.dono.pessoa !== pessoaId) return;
        const r = await definirPosicao({ banco, pessoa: pessoaId, geracao: dono.dono.geracao, aceite: ACEITO, agora: () => Date.now(), novoId: () => crypto.randomUUID() }, posicao);
        if (!r.ok && r.erro !== "superada") return setIndisponivel(true);
        await sincronizar(base);
      } catch {
        if (!cancelado) setIndisponivel(true); // armazenamento indisponível: a leitura segue; não afirmamos que salvou
      }
    })();
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `chave` resume a posição
  }, [liberada, decisao, pessoaId, chave]);

  if (!liberada) return null;
  if (decisao === "pendente") {
    const decidir = (fn: () => Promise<{ ok: boolean; erro?: string }>) =>
      iniciar(async () => {
        const r = await fn();
        if (!r.ok) return setErro(r.erro ?? "Não foi possível registrar sua escolha. Tente de novo.");
        roteador.refresh();
      });
    return (
      <div className="flex flex-col gap-2">
        {erro && <p role="alert" className="text-erro-texto">{erro}</p>}
        <AvisoConsentimento ocupado={ocupado} aoAceitar={() => decidir(aceitarConsentimentoBiblia)} aoRecusar={() => decidir(recusarConsentimentoBiblia)} />
      </div>
    );
  }
  return indisponivel ? (
    <p role="status" className="text-[13px] text-tinta-suave">
      Não foi possível guardar sua posição neste aparelho agora. A leitura continua normal.
    </p>
  ) : null;
}

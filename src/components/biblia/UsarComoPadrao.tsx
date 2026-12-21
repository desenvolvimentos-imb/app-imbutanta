"use client";
// "USAR COMO PADRÃO" no leitor (feature 030, T049). Só aparece com aceite ativo (a página decide): grava a versão padrão da CONTA pela
// fila local e envia ao servidor. Sem aceite, a escolha de versão continua valendo só na tela (nada é gravado).
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BotaoDeAcao } from "@/components/BotaoDeAcao";
import { abrirPessoal } from "@/lib/biblia/armazenamento";
import { escolherVersaoPadrao } from "@/lib/biblia/acoes-pessoais";
import { rpcPorAcoes } from "@/lib/biblia/rpc-por-acoes";

type Props = { pessoaId: string; versao: string; nomeDaVersao: string; versaoPadrao: string };

export function UsarComoPadrao({ pessoaId, versao, nomeDaVersao, versaoPadrao }: Props) {
  const roteador = useRouter();
  const [pendente, iniciar] = useTransition();
  const [padraoAgora, setPadraoAgora] = useState(versaoPadrao);
  const [aviso, setAviso] = useState<string | null>(null);
  const ehPadrao = padraoAgora === versao;

  function usar() {
    setAviso(null);
    iniciar(async () => {
      const r = await escolherVersaoPadrao({ banco: await abrirPessoal(), rpc: rpcPorAcoes, pessoa: pessoaId, agora: () => Date.now(), novoId: () => crypto.randomUUID() }, versao).catch(
        () => ({ ok: false as const, motivo: "armazenamento" as const }),
      );
      if (!r.ok) return setAviso("Não foi possível guardar sua escolha neste aparelho agora. Tente de novo.");
      setPadraoAgora(versao);
      if (r.pendentes > 0) setAviso("Sua escolha está guardada neste aparelho e será enviada quando houver conexão.");
      else roteador.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-1" data-testid="versao-padrao">
      {ehPadrao ? (
        <p className="text-[14px] text-tinta-suave">{nomeDaVersao} é a sua versão padrão.</p>
      ) : (
        <BotaoDeAcao variante="secundario" ocupado={pendente} textoOcupado="Guardando" onClick={usar}>
          Usar como padrão
        </BotaoDeAcao>
      )}
      {aviso && (
        <p role="status" className="text-[13px] text-tinta-suave">
          {aviso}
        </p>
      )}
    </div>
  );
}

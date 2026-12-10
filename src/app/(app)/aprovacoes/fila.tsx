"use client";
import { useActionState } from "react";
import { BotaoEnviar } from "@/components/Botao";
import { classesCartao } from "@/components/base/Cartao";
import { CirculoDeIniciais, iniciaisDePessoa } from "@/components/base/CirculoDeIniciais";
import { MensagemErro } from "@/components/MensagemErro";
import { FilaDeCartoes } from "@/components/padroes/FilaDeCartoes";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { decidirCadastro } from "./actions";

export type Pendente = { id: string; nome: string; criado_em: string };

// Data no formato brasileiro e fuso de São Paulo (constituição, restrições técnicas).
const formatarData = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(
    new Date(iso),
  );

function Decisao({ id, decisao, nome }: { id: string; decisao: "aprovar" | "recusar"; nome: string }) {
  return (
    <>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="decisao" value={decisao} />
      <BotaoEnviar variante={decisao === "aprovar" ? "primario" : "secundario"} aria-label={`${decisao === "aprovar" ? "Aprovar" : "Recusar"} ${nome}`}>
        {decisao === "aprovar" ? "Aprovar" : "Recusar"}
      </BotaoEnviar>
    </>
  );
}

// A decisão é o centro da tela e a fila costuma ser curta: continua em cartões, agora com busca e "Mostrar mais" quando cresce (022).
export function FilaDeAprovacao({ pendentes }: { pendentes: Pendente[] }) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(decidirCadastro, {});

  if (pendentes.length === 0) {
    return (
      <>
        <MensagemErro texto={estado.erro} />
        <p className={`${classesCartao()} text-base text-tinta-suave`}>Ninguém aguardando aprovação no momento.</p>
      </>
    );
  }

  return (
    <>
      <MensagemErro texto={estado.erro} />
      <FilaDeCartoes
        itens={pendentes}
        rotulo="Cadastros pendentes"
        rotuloMais="Mostrar mais cadastros"
        rotuloDaBusca="Buscar cadastro por nome"
        renderizar={(p) => (
          <li key={p.id} className={`${classesCartao()} flex flex-col gap-3.5`}>
            <div className="flex items-center gap-3">
              <CirculoDeIniciais texto={iniciaisDePessoa(p.nome)} tom="logo" tamanho={44} />
              <div className="min-w-0">
                <p className="break-words text-base font-extrabold leading-snug">{p.nome}</p>
                <p className="text-sm text-tinta-suave">Cadastro em {formatarData(p.criado_em)}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <form action={acao}>
                <Decisao id={p.id} decisao="aprovar" nome={p.nome} />
              </form>
              <form action={acao}>
                <Decisao id={p.id} decisao="recusar" nome={p.nome} />
              </form>
            </div>
          </li>
        )}
      />
    </>
  );
}

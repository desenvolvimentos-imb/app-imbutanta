"use client";
// Lista de seleção dos filtros de dados (028, ADR 0038): UM <select> nativo, qualquer que seja o número de opções. O nativo dá
// teclado, leitor de tela, rolagem de lista longa e o seletor do próprio sistema no celular, sem código nosso. Há duas formas:
//  - com `href` em cada opção: escolher NAVEGA para o endereço (o filtro continua valendo pela URL, como antes das pílulas);
//  - com `valor` e `aoMudar`: a escolha é só estado da tela (Equipe e Usuários, que filtram a lista no próprio navegador).
// Quem monta as opções decide qual é a atual; o servidor re-renderiza com ela marcada.
import { useId } from "react";
import { useRouter } from "next/navigation";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";

export type OpcaoDeFiltro = { rotulo: string; href: string; atual: boolean };
export type OpcaoLocal = { valor: string; rotulo: string };

type Comum = {
  /** Rótulo visível acima do campo (ex.: "Ministério", "Situação"). */
  rotulo: string;
  /** Nome acessível, se for mais completo que o rótulo (ex.: "Filtrar avisos por ministério"). */
  nomeAcessivel?: string;
  className?: string;
  /** No celular o rótulo fica só para o leitor de tela: a opção mostrada já diz o que se filtra. */
  rotuloSoNoComputador?: boolean;
};
type PorEndereco = Comum & { opcoes: readonly OpcaoDeFiltro[]; trocar?: "push" | "replace" };
type Local = Comum & { opcoesLocais: readonly OpcaoLocal[]; valor: string; aoMudar: (valor: string) => void };

export function SeletorDeFiltro(props: PorEndereco | Local) {
  const id = useId();
  const roteador = useRouter();
  const local = "opcoesLocais" in props;
  const atual = local ? props.valor : (props.opcoes.find((o) => o.atual) ?? props.opcoes[0])?.href;

  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${props.className ?? ""}`.trim()}>
      <label htmlFor={id} className={`${CLASSES_ROTULO} ${props.rotuloSoNoComputador ? "max-lg:sr-only" : ""}`.trim()}>
        {props.rotulo}
      </label>
      <select
        id={id}
        aria-label={props.nomeAcessivel}
        value={atual}
        onChange={(e) => {
          if ("opcoesLocais" in props) props.aoMudar(e.target.value);
          else if (props.trocar === "replace") roteador.replace(e.target.value);
          else roteador.push(e.target.value);
        }}
        className={CLASSES_CAMPO}
      >
        {local
          ? props.opcoesLocais.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.rotulo}
              </option>
            ))
          : props.opcoes.map((o) => (
              <option key={o.href} value={o.href}>
                {o.rotulo}
              </option>
            ))}
      </select>
    </div>
  );
}

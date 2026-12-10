// Estado vazio: o que a tela mostra quando não há nada (sem escala, sem informativo, falha ao carregar). Sempre diz o que aconteceu e,
// quando existe, o que fazer agora. Falha de carregamento usa o tom `atencao` (âmbar), NUNCA vermelho: não é erro da pessoa.
import type { ReactNode } from "react";
import { Icone, type NomeDoIcone } from "./Icone";

export function EstadoVazio({
  tom = "vazio",
  icone,
  titulo,
  texto,
  nivelDoTitulo,
  children,
  acao,
}: {
  tom?: "vazio" | "atencao";
  icone: NomeDoIcone;
  titulo: string;
  texto?: string;
  /** Quando o bloco é a tela inteira (situação da conta, falha geral), o título é o `<h1>` da página; por padrão é só um parágrafo em destaque. */
  nivelDoTitulo?: "h1" | "h2";
  /** Parágrafos a mais abaixo do texto (cada um um `<p>` do chamador). */
  children?: ReactNode;
  /** Botão ou link de ação, já montado pela tela (ex.: um link com `classesBotao`). */
  acao?: ReactNode;
}) {
  const Titulo = nivelDoTitulo ?? "p";
  const circulo = tom === "atencao" ? "bg-atencao-fundo text-atencao-texto" : "bg-marca-clara text-marca";
  return (
    <div role="status" className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <span className={`flex size-26 items-center justify-center rounded-full ${circulo}`}>
        <Icone nome={icone} tamanho={24} className="size-11" />
      </span>
      <Titulo className="font-titulo text-[21px] font-extrabold text-tinta">{titulo}</Titulo>
      {texto && <p className="w-[min(100%,300px)] text-base text-tinta-suave">{texto}</p>}
      {children && <div className="flex w-[min(100%,340px)] flex-col gap-3 text-base text-tinta-suave">{children}</div>}
      {acao && <div className="mt-1 w-[min(100%,300px)]">{acao}</div>}
    </div>
  );
}

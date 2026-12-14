// Opção de escolha (uma entre várias, ou várias): o CARTÃO INTEIRO é a área de toque (≥ 52 px). O `<input>` nativo cobre o cartão
// todo, transparente e POR CIMA do desenho (não "escondido" com sr-only): assim o toque, o teclado, o leitor de tela e os testes
// (`check()` clica no centro do próprio campo, e se um `<span>` o cobrisse, o Playwright recusaria o clique) funcionam como sempre.
// Marcada = fundo claro + borda de marca + círculo/quadrado preenchido + texto em negrito: três sinais além da cor.
//
// A `dica` (frase de apoio sob o nome) fica DENTRO do cartão mas fora do nome acessível: o nome do campo é só o `rotulo`, e a dica
// vira a descrição (`aria-describedby`). Assim `getByLabel("Louvor")` continua achando "Louvor" e não "Louvor Frase de apoio…".
import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { Icone } from "./Icone";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children"> & {
  tipo: "radio" | "caixa";
  /** O que se lê ao lado: vira o nome acessível do campo. */
  rotulo: ReactNode;
  dica?: string;
};

export function Opcao({ tipo, rotulo, dica, className = "", ...resto }: Props) {
  const id = useId();
  const idRotulo = `${id}-rotulo`;
  const idDica = `${id}-dica`;
  return (
    <label
      className={`group relative flex min-h-13 cursor-pointer items-center gap-3 rounded-opcao border-2 border-borda-controle bg-superficie px-4 py-3 text-base text-tinta has-checked:border-marca has-checked:bg-marca-clara has-checked:font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-marca has-disabled:cursor-not-allowed has-disabled:opacity-60 ${className}`.trim()}
    >
      <input
        type={tipo === "radio" ? "radio" : "checkbox"}
        className="peer absolute inset-0 z-10 m-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        aria-labelledby={idRotulo}
        aria-describedby={[dica ? idDica : null, resto["aria-describedby"]].filter(Boolean).join(" ") || undefined}
        {...resto}
      />
      <span
        aria-hidden="true"
        className={`flex size-6 shrink-0 items-center justify-center border-2 border-borda-controle bg-superficie text-na-marca peer-checked:border-marca peer-checked:bg-marca ${tipo === "radio" ? "rounded-full" : "rounded-md"}`}
      >
        <Icone nome="confirmar" tamanho={20} className="size-4 opacity-0 group-has-checked:opacity-100" />
      </span>
      <span className="flex flex-col">
        <span id={idRotulo}>{rotulo}</span>
        {dica && (
          <span id={idDica} className="text-sm font-normal text-tinta-suave">
            {dica}
          </span>
        )}
      </span>
    </label>
  );
}

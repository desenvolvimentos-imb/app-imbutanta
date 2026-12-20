// Campo de formulário acessível: rótulo sempre visível e erro ligado ao campo (aria-describedby) para leitores de tela (WCAG AA).
import { InputProsa } from "@/components/biblia/InputProsa";
import { Icone } from "@/components/base/Icone";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ERRO, CLASSES_ROTULO } from "./estilos-campo";

type Props = {
  nome: string;
  rotulo: string;
  /** `prosa` = texto livre que ganha o botão "Incluir referência" (opt-in explícito, feature 030); os demais tipos nunca ganham. */
  tipo?: "text" | "email" | "password" | "prosa";
  erro?: string;
  dica?: string;
  autoComplete?: string;
  defaultValue?: string;
  /** Campos são obrigatórios por padrão; use `false` para campos opcionais. */
  obrigatorio?: boolean;
  maxLength?: number;
  /** Quando vários formulários na mesma página têm um campo com o mesmo `name`, dá um id único a cada um. */
  idCampo?: string;
  /** Leva o foco ao campo quando ele aparece (ex.: ao abrir a edição de um nome). */
  autoFocus?: boolean;
};

export function Campo({ nome, rotulo, tipo = "text", erro, dica, autoComplete, defaultValue, obrigatorio = true, maxLength, idCampo, autoFocus }: Props) {
  const id = idCampo ?? nome;
  const idErro = `${id}-erro`;
  const idDica = `${id}-dica`;
  const descricao = [erro ? idErro : null, dica ? idDica : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={CLASSES_ROTULO}>
        {rotulo}
      </label>
      {tipo === "prosa" ? (
        <InputProsa
          id={id}
          nome={nome}
          rotulo={rotulo}
          obrigatorio={obrigatorio}
          maxLength={maxLength}
          autoComplete={autoComplete}
          defaultValue={defaultValue}
          autoFocus={autoFocus}
          invalido={Boolean(erro)}
          descricao={descricao}
        />
      ) : (
      <input
        id={id}
        name={nome}
        type={tipo}
        required={obrigatorio}
        maxLength={maxLength}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao}
        className={CLASSES_CAMPO}
      />
      )}
      {dica && (
        <p id={idDica} className={CLASSES_DICA}>
          {dica}
        </p>
      )}
      {erro && (
        <p id={idErro} className={CLASSES_ERRO}>
          <Icone nome="alerta" className="size-[18px]" />
          {erro}
        </p>
      )}
    </div>
  );
}

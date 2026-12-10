// Escolha do sexo: "Masculino" ou "Feminino", sem valor marcado de antemão. Grupo com rótulo e erro anunciado.
import { Icone } from "@/components/base/Icone";
import { Opcao } from "@/components/base/Opcao";
import { ExplicacaoDado, TEXTO_SEXO } from "./ExplicacaoDado";

type Props = { erro?: string; defaultValue?: string; idBase?: string };

const OPCOES = [
  { valor: "masculino", rotulo: "Masculino" },
  { valor: "feminino", rotulo: "Feminino" },
] as const;

export function CampoSexo({ erro, defaultValue, idBase = "sexo" }: Props) {
  const idErro = `${idBase}-erro`;
  const idDica = `${idBase}-dica`;
  return (
    <fieldset
      className="flex flex-col gap-2"
      aria-describedby={[erro ? idErro : null, idDica].filter(Boolean).join(" ")}
      aria-invalid={erro ? true : undefined}
    >
      <legend className="mb-1.5 text-[15px] font-bold text-tinta">Sexo</legend>
      <div className="grid grid-cols-2 gap-3">
        {OPCOES.map((o) => (
          <Opcao key={o.valor} tipo="radio" name="sexo" value={o.valor} defaultChecked={defaultValue === o.valor} required rotulo={o.rotulo} />
        ))}
      </div>
      <ExplicacaoDado id={idDica} texto={TEXTO_SEXO} />
      {erro && (
        <p id={idErro} className="flex items-center gap-1.5 text-sm font-semibold text-erro">
          <Icone nome="alerta" className="size-[18px]" />
          {erro}
        </p>
      )}
    </fieldset>
  );
}

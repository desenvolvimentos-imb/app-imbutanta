// Escolha do sexo: "Masculino" ou "Feminino", sem valor marcado de antemão. Grupo com rótulo e erro anunciado.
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
      <legend className="text-base font-medium text-slate-900">Sexo</legend>
      <div className="flex flex-wrap gap-3">
        {OPCOES.map((o) => (
          <label key={o.valor} className="flex min-h-12 items-center gap-3 rounded-lg border border-slate-500 bg-white px-4 text-base text-slate-900">
            <input type="radio" name="sexo" value={o.valor} defaultChecked={defaultValue === o.valor} required className="size-6 accent-blue-900" />
            {o.rotulo}
          </label>
        ))}
      </div>
      <ExplicacaoDado id={idDica} texto={TEXTO_SEXO} />
      {erro && (
        <p id={idErro} className="text-sm font-medium text-red-800">
          {erro}
        </p>
      )}
    </fieldset>
  );
}

// Sexo dos participantes do Louvor, SÓ LEITURA (013, História 8): quem informa é a própria pessoa (cadastro ou Minha conta). Usado apenas na
// composição vocal; visível a líderes e administradores (o banco decide; esta tela só aparece para eles).
import type { ParticipanteDeApoio } from "@/lib/louvor/dados";

const ROTULO = { masculino: "Masculino", feminino: "Feminino" } as const;

export function ListaSexoLeitura({ participantes }: { participantes: ParticipanteDeApoio[] }) {
  if (participantes.length === 0) {
    return <p className="rounded-lg bg-slate-100 p-4 text-lg">Ninguém participa deste ministério ainda.</p>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {participantes.map((p) => (
        <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-400 p-3">
          <span className="text-base font-medium">{p.nome}</span>
          {p.sexo ? (
            <span className="text-base">
              {ROTULO[p.sexo]} <span className="text-sm text-slate-700">(informado pela pessoa)</span>
            </span>
          ) : (
            <span className="text-base text-slate-800">ainda não informado pela pessoa</span>
          )}
        </li>
      ))}
    </ul>
  );
}

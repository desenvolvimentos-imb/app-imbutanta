// Sexo dos participantes do Louvor, SÓ LEITURA (013, História 8): quem informa é a própria pessoa (cadastro ou Minha conta). Usado apenas na
// composição vocal; visível a líderes e administradores (o banco decide; esta tela só aparece para eles).
// Lista com linhas dentro de um cartão: o nome à esquerda e o que a pessoa informou à direita.
import { Etiqueta } from "@/components/base/Etiqueta";
import type { ParticipanteDeApoio } from "@/lib/louvor/dados";

const ROTULO = { masculino: "Masculino", feminino: "Feminino" } as const;

export function ListaSexoLeitura({ participantes }: { participantes: ParticipanteDeApoio[] }) {
  if (participantes.length === 0) {
    return <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Ninguém participa deste ministério ainda.</p>;
  }
  return (
    <ul className="overflow-hidden rounded-cartao border border-borda bg-superficie">
      {participantes.map((p, i) => (
        <li key={p.id} className={`flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3 ${i > 0 ? "border-t border-linha-suave" : ""}`}>
          <span className="text-base font-bold text-tinta">{p.nome}</span>
          {p.sexo ? (
            <span className="text-base text-tinta">
              {ROTULO[p.sexo]} <span className="text-sm text-tinta-suave">(informado pela pessoa)</span>
            </span>
          ) : (
            <Etiqueta tom="atencao">ainda não informado pela pessoa</Etiqueta>
          )}
        </li>
      ))}
    </ul>
  );
}

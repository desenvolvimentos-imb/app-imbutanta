// Caixas de marcar para escolher ministérios (cadastro e tela de espera). Marcar é só um
// PEDIDO: o líder do ministério decide. Não mostra nada se não houver ministério para escolher.
import { Opcao } from "@/components/base/Opcao";
import type { Ministerio } from "@/lib/ministerios/consultas";

type Props = {
  ministerios: Pick<Ministerio, "id" | "nome" | "descricao">[];
  legenda: string;
  dica?: string;
};

export function SeletorMinisterios({ ministerios, legenda, dica }: Props) {
  if (ministerios.length === 0) return null;

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1.5 text-[15px] font-bold text-tinta">{legenda}</legend>
      {dica && <p className="text-[13px] text-tinta-suave">{dica}</p>}
      {ministerios.map((m) => (
        <Opcao key={m.id} tipo="caixa" id={`ministerio-${m.id}`} name="ministerios" value={m.id} rotulo={m.nome} dica={m.descricao ?? undefined} />
      ))}
    </fieldset>
  );
}

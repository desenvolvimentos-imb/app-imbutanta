// Filtro da lista de avisos: Todos, Gerais e um por ministério, numa lista de seleção (028); a escolha vai para o endereço (`?f=`).
import { SeletorDeFiltro } from "@/components/base/SeletorDeFiltro";
import type { MinisterioDoFiltro } from "@/lib/avisos/consultas";
import type { FiltroLista } from "@/lib/avisos/validacao";

export function FiltroAvisos({
  base,
  filtro,
  ministerios,
}: {
  /** Rota da lista: "/avisos" ou "/avisos/arquivados". */
  base: string;
  filtro: FiltroLista;
  ministerios: MinisterioDoFiltro[];
}) {
  const opcoes = [
    { rotulo: "Todos", href: base, atual: filtro.tipo === "todos" },
    { rotulo: "Gerais", href: `${base}?f=gerais`, atual: filtro.tipo === "gerais" },
    ...ministerios.map((m) => ({
      rotulo: m.nome,
      href: `${base}?f=${m.id}`,
      atual: filtro.tipo === "ministerio" && filtro.id === m.id,
    })),
  ];
  return <SeletorDeFiltro rotulo="Ministério" rotuloSoNoComputador nomeAcessivel="Filtrar avisos por ministério" opcoes={opcoes} />;
}

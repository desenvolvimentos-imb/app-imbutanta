// Filtro da Agenda: Todos, Meus ministérios, Igreja toda e um por ministério, numa lista de seleção (028). Cada opção leva ao endereço com o filtro (vale para lista e mês).
import { SeletorDeFiltro } from "@/components/base/SeletorDeFiltro";
import type { Filtro, Parametros } from "@/lib/agenda/filtros";
import { enderecoDaAgenda } from "@/lib/agenda/url";

export function FiltroDaAgenda({ parametros, ministerios }: { parametros: Parametros; ministerios: { id: string; nome: string }[] }) {
  const { filtro, mes } = parametros;
  const opcao = (rotulo: string, f: Filtro, ativo: boolean) => ({ rotulo, href: enderecoDaAgenda({ filtro: f, mes }), atual: ativo });
  return (
    <SeletorDeFiltro
      rotulo="Ministério"
      rotuloSoNoComputador
      nomeAcessivel="Filtrar a agenda por ministério"
      opcoes={[
        opcao("Todos", { tipo: "todos" }, filtro.tipo === "todos"),
        opcao("Meus ministérios", { tipo: "meus" }, filtro.tipo === "meus"),
        opcao("Igreja toda", { tipo: "igreja" }, filtro.tipo === "igreja"),
        ...ministerios.map((m) => opcao(m.nome, { tipo: "ministerio", ministerioId: m.id }, filtro.tipo === "ministerio" && filtro.ministerioId === m.id)),
      ]}
    />
  );
}

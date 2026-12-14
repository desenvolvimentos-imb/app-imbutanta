// Seletor da gestão de Estudos (028): as duas telas de gestão (estudos e trilhas) se alternam por aqui, em vez de dois botões
// "Gerenciar" e "Gerenciar trilhas" na área. Controle segmentado "Gerenciar" com Estudos | Trilhas; a opção atual leva
// `aria-current="page"`. Os endereços e os títulos das telas não mudam.
import { Segmentado } from "@/components/base/Segmentado";

export type GestaoAtual = "estudos" | "trilhas";

export function SeletorDeGestao({ atual }: { atual: GestaoAtual }) {
  return (
    <Segmentado
      rotuloDoGrupo="Gerenciar"
      opcoes={[
        { rotulo: "Estudos", href: "/estudos/gerenciar", atual: atual === "estudos" },
        { rotulo: "Trilhas", href: "/estudos/trilhas/gerenciar", atual: atual === "trilhas" },
      ]}
    />
  );
}

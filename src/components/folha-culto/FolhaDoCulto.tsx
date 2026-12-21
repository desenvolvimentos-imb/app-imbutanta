import type { Catalogo } from "@/lib/biblia/catalogo";
import type { VisaoDaFolha } from "@/lib/folha-culto/visao";
import { LeituraComLateral } from "@/components/padroes/LeituraComLateral";
import { CabecalhoDoCulto } from "./CabecalhoDoCulto";
import { OrdemDoCulto } from "./OrdemDoCulto";
import { EscalasDoCulto } from "./EscalasDoCulto";

export function FolhaDoCulto({ folha, catalogo }: { folha: VisaoDaFolha; catalogo: Catalogo }) {
  const { culto, escalas, ordem, duracaoPrevista, administrador } = folha;
  return (
    <>
      <CabecalhoDoCulto culto={culto} divergente={escalas.some((escala) => escala.divergente)} />
      <LeituraComLateral lateral={<EscalasDoCulto culto={culto} escalas={escalas} administrador={administrador} />}>
        <OrdemDoCulto ordem={ordem} duracaoPrevista={duracaoPrevista} catalogo={catalogo} />
      </LeituraComLateral>
    </>
  );
}

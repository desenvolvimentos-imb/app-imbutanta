import Link from "next/link";
import { classesBotao } from "@/components/estilos-botao";

export function BotaoFolhaDoCulto({ ocorrenciaId, podeVer }: { ocorrenciaId: string; podeVer: boolean }) {
  if (!podeVer) return null;

  return (
    <Link href={`/agenda/${ocorrenciaId}/folha`} prefetch={false} className={classesBotao("secundario")}>
      Ver folha do culto
    </Link>
  );
}

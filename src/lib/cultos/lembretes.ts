// "Precisa de você" (035): o que falta nos cultos dos próximos sete dias. QUEM é lembrado de quê vem do banco (`lembretes_dos_cultos`).
import { textoDaData } from "@/lib/agenda/formatar";
import { enderecoDoCultoNoMinisterio } from "@/lib/navegacao/volta";

export type LembreteDeCulto = {
  ocorrencia_id: string;
  data: string;
  /** Ministério que tem a função; nulo quando nenhum tem (aí o lembrete é dos administradores e leva à página do culto). */
  ordem_ministerio: string | null;
  musicas_ministerio: string | null;
  sem_ordem: boolean;
  sem_pregador: boolean;
  sem_musicas: boolean;
};

const destino = (ministerio: string | null, culto: string) => (ministerio ? enderecoDoCultoNoMinisterio(ministerio, culto) : `/cultos/${culto}`);

/** Ordem e pregação se fazem na mesma tela, então viram uma linha só quando as duas faltam. */
export function linhasDosLembretes(lembretes: readonly LembreteDeCulto[]): { chave: string; texto: string; href: string }[] {
  return lembretes.flatMap((l) => {
    const dia = textoDaData(l.data, false);
    const folha =
      l.sem_ordem && l.sem_pregador ? `Montar a ordem e a pregação do culto de ${dia}`
      : l.sem_ordem ? `Montar a ordem do culto de ${dia}`
      : l.sem_pregador ? `Definir quem prega no culto de ${dia}`
      : null;
    return [
      ...(folha ? [{ chave: `folha-${l.ocorrencia_id}`, texto: folha, href: destino(l.ordem_ministerio, l.ocorrencia_id) }] : []),
      ...(l.sem_musicas ? [{ chave: `musicas-${l.ocorrencia_id}`, texto: `Escolher as músicas do culto de ${dia}`, href: destino(l.musicas_ministerio, l.ocorrencia_id) }] : []),
    ];
  });
}

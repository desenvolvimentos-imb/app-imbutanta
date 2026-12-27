// "Ver histórico deste item" (029): link para o histórico já filtrado pelo item. Só aparece nas telas de gestão, que já são de quem administra ou lidera.
// É consulta de apoio: fica no FIM da tela, como link, para não disputar lugar com o que a pessoa veio fazer.
import Link from "next/link";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";

export function BotaoHistoricoDoItem({ tipo, id, ministerio }: { tipo?: string; id?: string; ministerio?: string }) {
  const q = new URLSearchParams();
  if (tipo) q.set("item_tipo", tipo);
  if (id) q.set("item_id", id);
  if (ministerio) q.set("ministerio", ministerio);
  return (
    <Link href={`/historico?${q.toString()}`} className={`${classesBotao("link")} w-fit gap-2 self-start font-bold`}>
      <Icone nome="relogio" />
      Ver histórico deste item
    </Link>
  );
}

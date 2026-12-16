// "Ver histórico deste item" (029): link para o histórico já filtrado pelo item. Só aparece nas telas de gestão, que já são de quem administra ou lidera.
import Link from "next/link";
import { classesBotao } from "@/components/estilos-botao";

export function BotaoHistoricoDoItem({ tipo, id, ministerio }: { tipo?: string; id?: string; ministerio?: string }) {
  const q = new URLSearchParams();
  if (tipo) q.set("item_tipo", tipo);
  if (id) q.set("item_id", id);
  if (ministerio) q.set("ministerio", ministerio);
  return (
    <Link href={`/historico?${q.toString()}`} className={classesBotao("secundario")}>
      Ver histórico deste item
    </Link>
  );
}

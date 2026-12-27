import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CLASSES_LINHA, CLASSES_LINHAS } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { classesBotao } from "@/components/estilos-botao";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarModelos } from "@/lib/cultos/consultas";

export const metadata: Metadata = { title: "Modelos de culto" };

// Modelos de ordem por tipo de culto (032): só quem organiza cultos.
export default async function PaginaModelos() {
  await exigirAcesso("/agenda");
  const modelos = await listarModelos();
  if (modelos === null) notFound();
  return (
    <>
      <h1 className="text-[28px] leading-tight">Modelos de culto</h1>
      <p className="text-base text-tinta-suave">Um ponto de partida para a ordem de cada tipo de culto. Mudar um modelo não altera os cultos já montados.</p>
      <Link href="/cultos/modelos/novo" className={`${classesBotao("primario")} sm:!w-auto sm:self-start sm:px-8`}>Novo modelo</Link>
      {modelos.length === 0 ? <EstadoVazio icone="calendario" titulo="Nenhum modelo." texto="Crie um para não começar do zero." /> : (
        <ul className={CLASSES_LINHAS}>
          {modelos.map((m) => (
            <li key={m.id}>
              <Link href={`/cultos/modelos/${m.id}`} className={`${CLASSES_LINHA} flex-col !items-start !gap-0.5`}>
                <span className="break-words font-bold text-marca">{m.nome}</span>
                <span className="break-words text-[13px] text-tinta-suave">{m.itens.map((i) => i.titulo).join(", ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

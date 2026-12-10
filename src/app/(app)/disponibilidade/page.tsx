import type { Metadata } from "next";
import Link from "next/link";
import { classesCartao } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { SeloConsulta } from "@/components/SeloDisponibilidade";
import { exigirAcesso } from "@/lib/auth/sessao";
import { minhasConsultas, type ConsultaParaResponder } from "@/lib/disponibilidade/consultas";
import { formatarDataCompleta } from "@/lib/disponibilidade/datas";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";

export const metadata: Metadata = { title: "Disponibilidade" };

function Cartao({ c }: { c: ConsultaParaResponder }) {
  return (
    <li>
      <Link href={`/disponibilidade/${c.id}`}
            className={`${classesCartao("padrao")} flex h-full flex-col gap-2 hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca`}>
        <p className="text-[13px] font-bold text-tinta-suave">{c.ministerio}</p>
        <div className="flex items-start justify-between gap-2">
          <p className="break-words font-titulo text-[17px] font-extrabold leading-snug text-tinta">{c.titulo}</p>
          <SeloConsulta aberta={c.aberta} motivo={c.motivo_fechada} />
        </div>
        <p className="text-[15px] text-tinta-suave">
          {c.datas.length} {c.datas.length === 1 ? "data" : "datas"}
          {c.prazo && ` · responda até ${formatarDataCompleta(c.prazo)}`}
        </p>
        {c.aberta && (
          <p>
            {c.sem_resposta > 0 ? (
              <Etiqueta tom="atencao" icone="ajuda">
                {c.sem_resposta} {c.sem_resposta === 1 ? "data sem resposta" : "datas sem resposta"}
              </Etiqueta>
            ) : (
              <Etiqueta tom="sucesso" icone="confirmar">Tudo respondido</Etiqueta>
            )}
          </p>
        )}
      </Link>
    </li>
  );
}

// "Disponibilidade": as consultas abertas dos meus ministérios. A tela existe para todos; quem não
// participa de nenhum ministério vê o estado vazio. Cada pessoa vê só o que é dela (RF-020).
export default async function PaginaDisponibilidade() {
  await exigirAcesso("/disponibilidade");
  const { abertas, fechadas_recentes } = await minhasConsultas();

  return (
    <>
      <h1 className="text-[28px] leading-tight">Disponibilidade</h1>
      <p className="text-base text-tinta-suave">Diga em quais datas você pode ser escalado.</p>

      {abertas.length === 0 ? (
        <EstadoVazio icone="calendario" titulo="Nenhuma consulta aberta no momento." texto="Quando um líder pedir a sua disponibilidade, a consulta aparece aqui." />
      ) : (
        <GradeDeCartoes>{abertas.map((c) => <Cartao key={c.id} c={c} />)}</GradeDeCartoes>
      )}

      {fechadas_recentes.length > 0 && (
        <section aria-labelledby="titulo-fechadas" className="flex flex-col gap-3">
          <h2 id="titulo-fechadas" className="font-titulo text-xl font-extrabold text-tinta">Fechadas recentemente</h2>
          <GradeDeCartoes>{fechadas_recentes.map((c) => <Cartao key={c.id} c={c} />)}</GradeDeCartoes>
        </section>
      )}
    </>
  );
}

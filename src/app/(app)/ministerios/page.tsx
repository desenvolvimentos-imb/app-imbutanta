import type { Metadata } from "next";
import { CartaoMinisterio } from "@/components/CartaoMinisterio";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarMinisterios } from "@/lib/ministerios/consultas";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";

export const metadata: Metadata = { title: "Ministérios" };

// Lista de ministérios. O administrador vê ativos e desativados e pode criar; as demais pessoas
// veem só os ativos (nome e descrição). Quem entra em quê é decidido pelo banco (RLS), não aqui.
export default async function PaginaMinisterios() {
  const perfil = await exigirAcesso("/ministerios");
  const ministerios = await listarMinisterios();
  const ativos = ministerios.filter((m) => m.ativo);
  const desativados = ministerios.filter((m) => !m.ativo);
  const ehAdmin = perfil.papel === "administrador";

  return (
    <>
      <h1 className="text-2xl font-bold">Ministérios</h1>

      <section aria-labelledby="titulo-ativos" className="flex flex-col gap-3">
        <h2 id="titulo-ativos" className="text-lg font-semibold">
          Ministérios ativos
        </h2>
        {ativos.length === 0 ? (
          <p className="rounded-lg bg-slate-100 p-4 text-lg">
            {ehAdmin
              ? "Ainda não há ministérios. Crie o primeiro em “Novo ministério”."
              : "Ainda não há ministérios cadastrados."}
          </p>
        ) : (
          <GradeDeCartoes>
            {ativos.map((m) => (
              <li key={m.id}>
                <CartaoMinisterio ministerio={m} />
              </li>
            ))}
          </GradeDeCartoes>
        )}
      </section>

      {ehAdmin && desativados.length > 0 && (
        <section aria-labelledby="titulo-desativados" className="flex flex-col gap-3">
          <h2 id="titulo-desativados" className="text-lg font-semibold">
            Ministérios desativados
          </h2>
          <GradeDeCartoes>
            {desativados.map((m) => (
              <li key={m.id}>
                <CartaoMinisterio ministerio={m} />
              </li>
            ))}
          </GradeDeCartoes>
        </section>
      )}
    </>
  );
}

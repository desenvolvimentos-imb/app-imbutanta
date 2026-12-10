import type { Metadata } from "next";
import { EstadoVazio } from "@/components/base/EstadoVazio";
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
  const separar = ehAdmin && desativados.length > 0;

  return (
    <>
      <h1 className="text-[28px] leading-tight">Ministérios</h1>

      <section aria-labelledby="titulo-ativos" className="flex flex-col gap-3">
        {/* O rótulo só aparece quando existe o grupo dos desativados (administrador); nas demais telas ele é só para leitor de tela. */}
        <h2
          id="titulo-ativos"
          className={separar ? "px-1 font-corpo text-xs font-extrabold uppercase tracking-[0.08em] text-tinta-suave" : "sr-only"}
        >
          Ministérios ativos
        </h2>
        {ativos.length === 0 ? (
          <EstadoVazio
            icone="pessoas"
            titulo={ehAdmin ? "Ainda não há ministérios." : "Ainda não há ministérios cadastrados."}
            texto={ehAdmin ? "Crie o primeiro em “Novo ministério”." : undefined}
          />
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

      {separar && (
        <section aria-labelledby="titulo-desativados" className="flex flex-col gap-3">
          <h2 id="titulo-desativados" className="px-1 font-corpo text-xs font-extrabold uppercase tracking-[0.08em] text-tinta-suave">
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

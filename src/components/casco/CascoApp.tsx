// A estrutura de toda tela logada: navegação principal (barra inferior ou coluna lateral, por CSS), cabeçalho, abas da
// seção e a área de conteúdo. Componente de SERVIDOR: pede as contagens de pendências mas NÃO as espera; entrega a promessa
// aos componentes de cliente, que a leem dentro de <Suspense>, para os indicadores não atrasarem o conteúdo (R-05).
import type { Perfil } from "@/lib/auth/perfil";
import { obterPendencias } from "@/lib/navegacao/pendencias";
import { SincronizarAparelho } from "@/components/SincronizarAparelho";
import { AbasDeSecao } from "./AbasDeSecao";
import { AtualizarAoVoltar } from "./AtualizarAoVoltar";
import { CabecalhoApp } from "./CabecalhoApp";
import { ConteudoDoCasco } from "./ConteudoDoCasco";
import { NavegacaoPrincipal } from "./NavegacaoPrincipal";

export function CascoApp({ perfil, children }: { perfil: Perfil; children: React.ReactNode }) {
  const contexto = { papel: perfil.papel, lidera: perfil.lidera };
  const pendencias = obterPendencias(perfil.papel, perfil.lidera);
  return (
    <>
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-controle focus:bg-superficie focus:px-4 focus:py-2 focus:font-bold focus:text-marca focus:outline-3 focus:outline-marca"
      >
        Pular para o conteúdo
      </a>
      <AtualizarAoVoltar />
      <SincronizarAparelho />
      <div className="group/casco flex min-h-dvh flex-col lg:flex-row">
        <NavegacaoPrincipal pendencias={pendencias} />
        <div className="flex min-w-0 flex-1 flex-col">
          <CabecalhoApp nome={perfil.nome} contexto={contexto} pendencias={pendencias} />
          <AbasDeSecao contexto={contexto} pendencias={pendencias} />
          <ConteudoDoCasco>{children}</ConteudoDoCasco>
        </div>
      </div>
    </>
  );
}

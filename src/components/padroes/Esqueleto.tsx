// Esqueleto de tela (funcionalidade 023): a casca do conteúdo em formas neutras, mostrada enquanto o conteúdo verdadeiro chega.
// REGRAS: nunca texto, nome nem número inventado (só `<div>`); tudo escondido de leitor de tela (`aria-hidden`) e fora do foco
// (`inert`); usa as mesmas larguras, espaços e cartões das telas reais (`Pagina`, `Cartao`) para nada pular quando o conteúdo chega.
// O casco (cabeçalho, navegação, abas e título da área) continua na tela, porque `loading.tsx` só troca o conteúdo.
import type { FormaDoEsqueleto } from "@/lib/navegacao/forma-esqueleto";
import { Pagina } from "./Pagina";

type Largura = "padrao" | "estreita" | "leitura";

export function EsqueletoBloco({ className = "" }: { className?: string }) {
  return <div className={`esqueleto-bloco rounded-controle ${className}`.trim()} />;
}

/** Raiz de todo esqueleto: marcação para testes, atraso de entrada (`.esqueleto`) e fora da árvore de acessibilidade. */
function Raiz({ largura = "padrao", children }: { largura?: Largura; children: React.ReactNode }) {
  return (
    <div data-testid="esqueleto" aria-hidden="true" inert className="esqueleto">
      <Pagina variante={largura}>{children}</Pagina>
    </div>
  );
}

const Titulo = () => <EsqueletoBloco className="h-8 w-2/3 max-w-sm lg:hidden" />;

function CartaoVazio({ linhas = 2 }: { linhas?: number }) {
  return (
    <div className="flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4">
      <EsqueletoBloco className="h-5 w-3/5" />
      {Array.from({ length: linhas }, (_, i) => (
        <EsqueletoBloco key={i} className={`h-4 ${i === linhas - 1 ? "w-2/5" : "w-full"}`} />
      ))}
    </div>
  );
}

/** Lista de cartões: início, escalas, ministérios, avisos, informativos, estudos, trilhas. Mesma grade de 1, 2 e 3 colunas. */
export function EsqueletoListaDeCartoes({ quantidade = 6 }: { quantidade?: number }) {
  return (
    <Raiz>
      <Titulo />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: quantidade }, (_, i) => (
          <CartaoVazio key={i} />
        ))}
      </div>
    </Raiz>
  );
}

/** Linhas de tabela ou de lista de pessoas: usuários, participantes, aprovações. */
export function EsqueletoTabela({ linhas = 8 }: { linhas?: number }) {
  return (
    <Raiz>
      <Titulo />
      <EsqueletoBloco className="h-12 w-full max-w-md" />
      <div className="flex flex-col rounded-cartao border border-borda bg-superficie">
        {Array.from({ length: linhas }, (_, i) => (
          <div key={i} className="flex items-center gap-3 border-b border-linha-suave p-4 last:border-b-0">
            <EsqueletoBloco className="size-10 shrink-0 !rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <EsqueletoBloco className="h-4 w-2/5" />
              <EsqueletoBloco className="h-3.5 w-1/4" />
            </div>
            <EsqueletoBloco className="hidden h-9 w-24 sm:block" />
          </div>
        ))}
      </div>
    </Raiz>
  );
}

/** Bloco de leitura com largura de linha confortável: estudos, informativos, avisos. */
export function EsqueletoLeitura() {
  return (
    <Raiz largura="leitura">
      <EsqueletoBloco className="h-9 w-4/5" />
      <EsqueletoBloco className="h-4 w-1/3" />
      <EsqueletoBloco className="h-48 w-full !rounded-cartao" />
      {Array.from({ length: 7 }, (_, i) => (
        <EsqueletoBloco key={i} className={`h-4 ${i % 4 === 3 ? "w-3/5" : "w-full"}`} />
      ))}
    </Raiz>
  );
}

/** Campos de um formulário: conta, gestão, nova escala. */
export function EsqueletoFormulario({ campos = 4 }: { campos?: number }) {
  return (
    <Raiz largura="estreita">
      <Titulo />
      {Array.from({ length: campos }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <EsqueletoBloco className="h-4 w-1/3" />
          <EsqueletoBloco className="h-12 w-full" />
        </div>
      ))}
      <EsqueletoBloco className="h-12 w-full" />
    </Raiz>
  );
}

/** Cartões de número e uma tabela: relatórios. */
export function EsqueletoNumeros() {
  return (
    <Raiz>
      <Titulo />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4">
            <EsqueletoBloco className="h-4 w-3/5" />
            <EsqueletoBloco className="h-9 w-2/5" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4">
        {Array.from({ length: 5 }, (_, i) => (
          <EsqueletoBloco key={i} className="h-5 w-full" />
        ))}
      </div>
    </Raiz>
  );
}

/** Esqueleto geral (qualquer tela sem forma própria). */
export const EsqueletoPadrao = () => <EsqueletoListaDeCartoes quantidade={4} />;

/** O esqueleto da forma escolhida para o destino (ver `formaDoEsqueleto`). */
export function EsqueletoDaForma({ forma }: { forma: FormaDoEsqueleto }) {
  switch (forma) {
    case "tabela":
      return <EsqueletoTabela />;
    case "leitura":
      return <EsqueletoLeitura />;
    case "formulario":
      return <EsqueletoFormulario />;
    case "numeros":
      return <EsqueletoNumeros />;
    default:
      return <EsqueletoListaDeCartoes />;
  }
}

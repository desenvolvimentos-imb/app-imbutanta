// Erros de validação das regras, em português, cada um com a regra e o campo. `role="alert"` faz o
// leitor de tela anunciar; usada na edição, na publicação e na importação. Faixa de erro (ícone + texto + cor).
import { Icone } from "@/components/base/Icone";
import type { ErroDeRegra } from "@/lib/louvor/conjunto-regras";

type Erro = Pick<ErroDeRegra, "mensagem">;

export function ListaErrosRegras({ erros, titulo = "Corrija estes pontos:" }: { erros: Erro[]; titulo?: string }) {
  if (erros.length === 0) return null;
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-controle border-2 border-erro bg-erro-fundo p-3 text-base text-erro-texto">
      <Icone nome="alerta" tamanho={22} className="mt-px" />
      <div className="flex min-w-0 flex-col gap-2">
        <p className="font-bold">{titulo}</p>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {erros.map((e, i) => <li key={`${i}-${e.mensagem}`}>{e.mensagem}</li>)}
        </ul>
      </div>
    </div>
  );
}

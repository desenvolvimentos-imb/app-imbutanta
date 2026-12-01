// Erros de validação das regras, em português, cada um com a regra e o campo. `role="alert"` faz o
// leitor de tela anunciar; usada na edição, na publicação e na importação.
import type { ErroDeRegra } from "@/lib/louvor/conjunto-regras";

type Erro = Pick<ErroDeRegra, "mensagem">;

export function ListaErrosRegras({ erros, titulo = "Corrija estes pontos:" }: { erros: Erro[]; titulo?: string }) {
  if (erros.length === 0) return null;
  return (
    <div role="alert" className="flex flex-col gap-2 rounded-lg border border-red-800 bg-red-50 p-3 text-base text-red-950">
      <p className="font-semibold"><span aria-hidden="true">⚠ </span>{titulo}</p>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        {erros.map((e, i) => <li key={`${i}-${e.mensagem}`}>{e.mensagem}</li>)}
      </ul>
    </div>
  );
}

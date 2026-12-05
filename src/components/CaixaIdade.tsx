// Confirmação de idade (RF-007): 18 anos ou mais, ou autorização de um responsável. Sem ela o cadastro não conclui.
import Link from "next/link";

export function CaixaIdade({ erro, marcada }: { erro?: string; marcada?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-start gap-3">
        <input
          id="maioridade"
          type="checkbox"
          name="maioridade"
          defaultChecked={marcada}
          required
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? "maioridade-erro" : undefined}
          className="mt-1 size-6 shrink-0 accent-blue-900"
        />
        <label htmlFor="maioridade" className="text-base text-slate-900">
          Tenho 18 anos ou mais, ou tenho autorização de um responsável para usar o app.{" "}
          <span className="text-sm text-slate-700">
            Veja os{" "}
            <Link href="/termos" className="font-semibold text-blue-900 underline">
              Termos de Uso
            </Link>{" "}
            e a{" "}
            <Link href="/privacidade" className="font-semibold text-blue-900 underline">
              Política de Privacidade
            </Link>
            .
          </span>
        </label>
      </div>
      {erro && (
        <p id="maioridade-erro" className="text-sm font-medium text-red-800">
          {erro}
        </p>
      )}
    </div>
  );
}

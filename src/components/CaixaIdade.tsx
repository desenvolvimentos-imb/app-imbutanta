// Confirmação de idade (RF-007): 18 anos ou mais, ou autorização de um responsável. Sem ela o cadastro não conclui.
import Link from "next/link";
import { Icone } from "@/components/base/Icone";
import { Opcao } from "@/components/base/Opcao";

export function CaixaIdade({ erro, marcada }: { erro?: string; marcada?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Opcao
        tipo="caixa"
        id="maioridade"
        name="maioridade"
        defaultChecked={marcada}
        required
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? "maioridade-erro" : undefined}
        rotulo={
          <>
            Tenho 18 anos ou mais, ou tenho autorização de um responsável para usar o app.{" "}
            <span className="text-sm font-normal text-tinta-suave">
              Veja os{" "}
              <Link href="/termos" className="font-semibold text-marca underline">
                Termos de Uso
              </Link>{" "}
              e a{" "}
              <Link href="/privacidade" className="font-semibold text-marca underline">
                Política de Privacidade
              </Link>
              .
            </span>
          </>
        }
      />
      {erro && (
        <p id="maioridade-erro" className="flex items-center gap-1.5 text-sm font-semibold text-erro">
          <Icone nome="alerta" className="size-[18px]" />
          {erro}
        </p>
      )}
    </div>
  );
}

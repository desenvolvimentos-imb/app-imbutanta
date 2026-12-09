// Um número de relatório (feature 020): nome claro, o valor e, ao lado, COMO foi calculado (RF-023). Sem valor ("sem base") mostra "Nada neste período" em vez de
// um zero enganoso. Variação ou alerta levam símbolo e texto, nunca só cor (RF-030). Componente puro: vale na tela, na impressão e na tela do servidor.
import { TEXTOS } from "@/lib/relatorios/texto";

export type TomDoCartao = "normal" | "atencao";

export function CartaoNumero({
  nome,
  valor,
  formula,
  tom = "normal",
  complemento,
}: {
  nome: string;
  /** `null` = sem base (percentual sem total, por exemplo). */
  valor: string | number | null;
  formula: string;
  tom?: TomDoCartao;
  complemento?: React.ReactNode;
}) {
  const semBase = valor === null;
  return (
    <div
      data-testid="cartao-numero"
      className={`flex h-full flex-col gap-1 rounded-lg border-2 p-4 print:break-inside-avoid ${tom === "atencao" ? "border-amber-700 bg-amber-50" : "border-slate-300 bg-white"}`}
    >
      <p className="text-base font-semibold text-slate-900">{nome}</p>
      <p className={semBase ? "text-lg font-semibold text-slate-700" : "text-3xl font-bold text-blue-950"}>
        {tom === "atencao" && !semBase ? <span aria-hidden="true">⚠ </span> : null}
        {semBase ? TEXTOS.nadaNestePeriodo : valor}
        {tom === "atencao" && !semBase ? <span className="sr-only"> (precisa de atenção)</span> : null}
      </p>
      {complemento}
      <p className="text-sm text-slate-700">
        <span className="font-semibold">Como foi calculado:</span> {formula}.
      </p>
    </div>
  );
}

/** Grade de cartões: empilhados no celular, lado a lado no computador. */
export function GradeDeNumeros({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={rotulo} className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 print:grid-cols-2">
      {children}
    </div>
  );
}

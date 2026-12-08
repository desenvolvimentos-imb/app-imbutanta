"use client";
// Telefone (WhatsApp): por padrão brasileiro, com máscara (11) 95673-2628; a opção "Meu número é de outro país" troca para país + número.
// Componente de cliente: NÃO importa a biblioteca de telefones (só a máscara escrita à mão e a lista de países já pronta, vinda do servidor);
// a validação de verdade é do servidor e do banco. Cada modo guarda o que a pessoa digitou, então alternar não apaga nada.
import { useLayoutEffect, useRef, useState } from "react";
import { aplicarMascaraBr, posicaoDoCursor, soDigitos } from "@/lib/telefone/mascara-br";
import { EXEMPLO_BR } from "@/lib/telefone/mensagens";
import type { PaisTelefone } from "@/lib/telefone/tipos";
import { ExplicacaoDado, TEXTO_TELEFONE } from "./ExplicacaoDado";

type Props = {
  erro?: string;
  /** Erro do país (modo internacional). */
  erroPais?: string;
  /** Lista de países já pronta (modo internacional). Sem ela, só o número brasileiro. */
  paises?: PaisTelefone[];
  /** Valor salvo (E.164) e país, ou o digitado de volta do servidor. */
  salvo?: { e164?: string | null; pais?: string | null; modo?: string; digitado?: string };
  idBase?: string;
};

const CLASSE_CAMPO =
  "min-h-12 rounded-lg border border-slate-500 bg-white px-3 text-base text-slate-900 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700";

function inicial(salvo: Props["salvo"], paises: PaisTelefone[]) {
  const e164 = salvo?.e164 ?? "";
  const pais = salvo?.pais ?? "";
  if (salvo?.digitado !== undefined) {
    return salvo.modo === "internacional"
      ? { internacional: true, br: "", intl: salvo.digitado, pais }
      : { internacional: false, br: aplicarMascaraBr(salvo.digitado), intl: "", pais: "" };
  }
  if (e164 && pais && pais !== "BR") {
    const ddi = paises.find((p) => p.iso === pais)?.ddi ?? "";
    return { internacional: true, br: "", intl: ddi && e164.startsWith(`+${ddi}`) ? e164.slice(ddi.length + 1) : e164.slice(1), pais };
  }
  if (e164.startsWith("+55")) return { internacional: false, br: aplicarMascaraBr(e164.slice(3)), intl: "", pais: "" };
  return { internacional: false, br: "", intl: "", pais: "" };
}

export function CampoTelefone({ erro, erroPais, paises = [], salvo, idBase = "telefone" }: Props) {
  const ini = inicial(salvo, paises);
  const [internacional, setInternacional] = useState(ini.internacional);
  const [br, setBr] = useState(ini.br);
  const [intl, setIntl] = useState(ini.intl);
  const [pais, setPais] = useState(ini.pais);
  const ref = useRef<HTMLInputElement>(null);
  const cursorPendente = useRef<number | null>(null);
  // Cursor restaurado no efeito de layout (antes da pintura e da próxima tecla): `requestAnimationFrame` podia chegar depois de uma tecla.
  useLayoutEffect(() => {
    if (cursorPendente.current !== null && ref.current) {
      ref.current.setSelectionRange(cursorPendente.current, cursorPendente.current);
      cursorPendente.current = null;
    }
  }, [br]);

  const idErro = `${idBase}-erro`;
  const idDica = `${idBase}-dica`;
  const idExemplo = `${idBase}-exemplo`;
  const idPais = `${idBase}-pais`;
  const idErroPais = `${idBase}-pais-erro`;
  const escolhido = paises.find((p) => p.iso === pais);
  const exemplo = internacional ? (escolhido?.exemplo ? `${escolhido.exemplo}` : "") : EXEMPLO_BR;

  function aoMudarBr(e: React.ChangeEvent<HTMLInputElement>) {
    const campo = e.target;
    const cursor = campo.selectionStart ?? campo.value.length;
    const digitosAntes = soDigitos(campo.value.slice(0, cursor)).length;
    const bruto = soDigitos(campo.value);
    // Colar com o código do país (+55): tira, para a máscara não cortar os dígitos finais.
    const semPais = bruto.length > 11 && bruto.startsWith("55") ? bruto.slice(2) : bruto;
    const formatado = aplicarMascaraBr(semPais);
    setBr(formatado);
    cursorPendente.current = posicaoDoCursor(formatado, semPais === bruto ? digitosAntes : formatado.length);
  }

  return (
    <div className="flex flex-col gap-2">
      <input type="hidden" name="telefone_modo" value={internacional ? "internacional" : "br"} />

      {internacional && (
        <div className="flex flex-col gap-1">
          <label htmlFor={idPais} className="text-base font-medium text-slate-900">
            País do número
          </label>
          <select
            id={idPais}
            name="telefone_pais"
            required
            value={pais}
            onChange={(e) => setPais(e.target.value)}
            aria-invalid={erroPais ? true : undefined}
            aria-describedby={erroPais ? idErroPais : undefined}
            className={CLASSE_CAMPO}
          >
            <option value="">Escolha o país</option>
            {paises.map((p) => (
              <option key={p.iso} value={p.iso}>
                {p.nome} (+{p.ddi})
              </option>
            ))}
          </select>
          {erroPais && (
            <p id={idErroPais} className="text-sm font-medium text-red-800">
              {erroPais}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-1">
        <label htmlFor={idBase} className="text-base font-medium text-slate-900">
          Telefone (WhatsApp)
        </label>
        {internacional ? (
          <input
            key="internacional"
            id={idBase}
            name="telefone"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            required
            value={intl}
            onChange={(e) => setIntl(e.target.value)}
            placeholder={exemplo}
            aria-invalid={erro ? true : undefined}
            aria-describedby={[erro ? idErro : null, idExemplo, idDica].filter(Boolean).join(" ")}
            className={CLASSE_CAMPO}
          />
        ) : (
          <input
            key="br"
            ref={ref}
            id={idBase}
            name="telefone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            required
            value={br}
            onChange={aoMudarBr}
            placeholder={EXEMPLO_BR}
            aria-invalid={erro ? true : undefined}
            aria-describedby={[erro ? idErro : null, idExemplo, idDica].filter(Boolean).join(" ")}
            className={CLASSE_CAMPO}
          />
        )}
        <p id={idExemplo} className="text-sm text-slate-700">
          {internacional ? (exemplo ? `Exemplo neste país: ${exemplo}. Digite o número completo, com o código local quando houver.` : "Escolha o país para ver um exemplo. Digite o número completo, com o código local quando houver.") : `Exemplo: ${EXEMPLO_BR}`}
        </p>
        <ExplicacaoDado id={idDica} texto={TEXTO_TELEFONE} />
        {erro && (
          <p id={idErro} className="text-sm font-medium text-red-800">
            {erro}
          </p>
        )}
      </div>

      {paises.length > 0 && (
        <label className="flex min-h-12 items-center gap-3 text-base text-slate-900">
          <input
            type="checkbox"
            checked={internacional}
            onChange={(e) => setInternacional(e.target.checked)}
            className="size-6 shrink-0 accent-blue-900"
          />
          Meu número é de outro país
        </label>
      )}
    </div>
  );
}

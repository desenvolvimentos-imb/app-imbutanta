"use client";
// Telefone (WhatsApp) brasileiro com máscara (11) 95673-2628. Componente de cliente: NÃO importa a biblioteca de telefones
// (só a máscara escrita à mão); a validação de verdade é do servidor e do banco.
import { useLayoutEffect, useRef, useState } from "react";
import { aplicarMascaraBr, posicaoDoCursor, soDigitos } from "@/lib/telefone/mascara-br";
import { EXEMPLO_BR } from "@/lib/telefone/mensagens";
import { ExplicacaoDado, TEXTO_TELEFONE } from "./ExplicacaoDado";

type Props = { erro?: string; defaultValue?: string; idBase?: string };

export function CampoTelefone({ erro, defaultValue = "", idBase = "telefone" }: Props) {
  const [valor, setValor] = useState(defaultValue ? aplicarMascaraBr(defaultValue.startsWith("+55") ? defaultValue.slice(3) : defaultValue) : "");
  const ref = useRef<HTMLInputElement>(null);
  // Posição do cursor a restaurar depois de reformatar. Feito no efeito de layout (antes da pintura e da próxima tecla), não em
  // `requestAnimationFrame`, que podia chegar depois de uma tecla digitada logo em seguida.
  const cursorPendente = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (cursorPendente.current !== null && ref.current) {
      ref.current.setSelectionRange(cursorPendente.current, cursorPendente.current);
      cursorPendente.current = null;
    }
  }, [valor]);
  const idErro = `${idBase}-erro`;
  const idDica = `${idBase}-dica`;
  const idExemplo = `${idBase}-exemplo`;

  function aoMudar(e: React.ChangeEvent<HTMLInputElement>) {
    const campo = e.target;
    const cursor = campo.selectionStart ?? campo.value.length;
    const digitosAntes = soDigitos(campo.value.slice(0, cursor)).length;
    const bruto = soDigitos(campo.value);
    // Colar com o código do país (+55): tira, para a máscara não cortar os dígitos finais.
    const semPais = bruto.length > 11 && bruto.startsWith("55") ? bruto.slice(2) : bruto;
    const formatado = aplicarMascaraBr(semPais);
    setValor(formatado);
    cursorPendente.current = posicaoDoCursor(formatado, semPais === bruto ? digitosAntes : formatado.length);
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={idBase} className="text-base font-medium text-slate-900">
        Telefone (WhatsApp)
      </label>
      <input
        ref={ref}
        id={idBase}
        name="telefone"
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        required
        value={valor}
        onChange={aoMudar}
        placeholder={EXEMPLO_BR}
        aria-invalid={erro ? true : undefined}
        aria-describedby={[erro ? idErro : null, idExemplo, idDica].filter(Boolean).join(" ")}
        className="min-h-12 rounded-lg border border-slate-500 bg-white px-3 text-base text-slate-900 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
      />
      <input type="hidden" name="telefone_modo" value="br" />
      <p id={idExemplo} className="text-sm text-slate-700">
        Exemplo: {EXEMPLO_BR}
      </p>
      <ExplicacaoDado id={idDica} texto={TEXTO_TELEFONE} />
      {erro && (
        <p id={idErro} className="text-sm font-medium text-red-800">
          {erro}
        </p>
      )}
    </div>
  );
}

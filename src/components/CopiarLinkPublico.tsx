"use client";
// "Copiar link público" (administrador, na gestão, só em informativo geral, público e publicado): copia o endereço
// permanente do informativo. Se o navegador não deixar usar a área de transferência, mostra o endereço num campo
// para copiar à mão (nunca falha em silêncio).
import { useRef, useState } from "react";
import { caminhoInformativoPublico } from "@/lib/informativos/url-publica";

export function CopiarLinkPublico({ id, titulo }: { id: string; titulo: string }) {
  const [estado, setEstado] = useState<"parado" | "copiado" | "manual">("parado");
  const [endereco, setEndereco] = useState("");
  const campo = useRef<HTMLInputElement>(null);

  async function copiar() {
    const url = `${window.location.origin}${caminhoInformativoPublico(id)}`;
    setEndereco(url);
    try {
      await navigator.clipboard.writeText(url);
      setEstado("copiado");
    } catch {
      setEstado("manual");
      // O campo só existe depois da renderização; seleciona o endereço para facilitar.
      setTimeout(() => campo.current?.select(), 0);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={copiar}
        aria-label={`Copiar link público: ${titulo}`}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-borda-controle bg-white px-4 text-base font-semibold text-tinta hover:bg-fundo focus:outline-3 focus:outline-offset-2 focus:outline-marca"
      >
        Copiar link público
      </button>
      <p role="status" className="text-base text-sucesso-texto">
        {estado === "copiado" ? "Link copiado." : ""}
      </p>
      {estado === "manual" && (
        <label className="flex flex-col gap-1 text-base font-medium">
          Copie o link abaixo
          <input
            ref={campo}
            readOnly
            value={endereco}
            onFocus={(e) => e.currentTarget.select()}
            className="min-h-12 rounded-lg border border-borda-controle px-3 text-base font-normal"
          />
        </label>
      )}
    </div>
  );
}

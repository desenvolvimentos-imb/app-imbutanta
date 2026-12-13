"use client";
// Botão de um formato da cópia (CS-002): ao enviar, mostra "Gerando a cópia…" enquanto o servidor trabalha. O envio continua sendo um formulário
// comum (funciona sem JavaScript). Quando a resposta é um arquivo a página não muda, então o aviso some sozinho depois de alguns segundos; se for uma
// falha ou o limite, o servidor redireciona e a página é recarregada com a mensagem.
import { useEffect, useRef, useState } from "react";
import type { FormatoCopia } from "@/lib/meus-dados/consultas";
import { classesBotao } from "./estilos-botao";

const MS_ATE_ESQUECER = 6000;

export function BotaoBaixar({ formato, texto, marcado }: { formato: FormatoCopia; texto: string; marcado: boolean }) {
  const [gerando, setGerando] = useState(false);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (temporizador.current) clearTimeout(temporizador.current); }, []);

  return (
    <form
      method="post"
      action="/meus-dados/baixar"
      onSubmit={() => {
        setGerando(true);
        temporizador.current = setTimeout(() => setGerando(false), MS_ATE_ESQUECER);
      }}
    >
      <input type="hidden" name="formato" value={formato} />
      <button type="submit" className={classesBotao(marcado ? "primario" : "secundario")} aria-describedby="alerta-cuidado" aria-busy={gerando}>
        {marcado ? `Baixar agora: ${texto}` : texto}
      </button>
      <p role="status" className="mt-1 text-base text-tinta-suave">
        {gerando ? "Gerando a cópia…" : ""}
      </p>
    </form>
  );
}
